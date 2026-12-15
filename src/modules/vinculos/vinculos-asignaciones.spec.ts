import {
  DomainConflictError,
  DomainForbiddenError,
  DomainNotFoundError,
  DomainRuleViolationError,
} from '../../common/domain/domain-error';
import { AuthenticatedUser } from '../../common/domain/authenticated-user';
import { Asignacion } from '../asignaciones/domain/asignacion.entity';
import { IAsignacionRepository } from '../asignaciones/domain/asignacion.repository';
import { AsignarRutinaUseCase } from '../asignaciones/application/asignar-rutina.use-case';
import { ObtenerAsignacionActivaUseCase } from '../asignaciones/application/obtener-asignacion-activa.use-case';
import { Ejercicio } from '../ejercicios/domain/ejercicio.entity';
import { IEjercicioRepository } from '../ejercicios/domain/ejercicio.repository';
import { Rutina } from '../rutinas/domain/rutina.entity';
import { IRutinaRepository } from '../rutinas/domain/rutina.repository';
import { Usuario } from '../usuarios/domain/usuario.entity';
import { IUsuarioRepository } from '../usuarios/domain/usuario.repository';
import { AceptarVinculoUseCase } from './application/aceptar-vinculo.use-case';
import { FinalizarVinculoUseCase } from './application/finalizar-vinculo.use-case';
import { ListarVinculosUseCase } from './application/listar-vinculos.use-case';
import { SolicitarVinculoUseCase } from './application/solicitar-vinculo.use-case';
import { Vinculo } from './domain/vinculo.entity';
import { IVinculoRepository } from './domain/vinculo.repository';

class MemEjRepo implements IEjercicioRepository {
  items = new Map<string, Ejercicio>();
  async findAll() {
    return Array.from(this.items.values());
  }
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findByIds(ids: string[]) {
    return ids
      .map((id) => this.items.get(id))
      .filter((e): e is Ejercicio => !!e);
  }
  async findByNombreIgnoreCase() {
    return null;
  }
  async isUsed() {
    return false;
  }
  async usedIds() {
    return new Set<string>();
  }
  async save(e: Ejercicio) {
    this.items.set(e.id, e);
    return e;
  }
}

class MemVinculoRepo implements IVinculoRepository {
  items = new Map<string, Vinculo>();
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findPendingOrActive(e: string, a: string) {
    for (const v of this.items.values()) {
      if (v.entrenadorId === e && v.alumnoId === a && v.estado !== 'FINALIZADO')
        return v;
    }
    return null;
  }
  async hasActiveLink(e: string, a: string) {
    for (const v of this.items.values()) {
      if (v.entrenadorId === e && v.alumnoId === a && v.estado === 'ACTIVO')
        return true;
    }
    return false;
  }
  async findByEntrenador(e: string) {
    return Array.from(this.items.values()).filter((v) => v.entrenadorId === e);
  }
  async findByAlumno(a: string) {
    return Array.from(this.items.values()).filter((v) => v.alumnoId === a);
  }
  async save(v: Vinculo) {
    this.items.set(v.id, v);
    return v;
  }
}

class MemAsignacionRepo implements IAsignacionRepository {
  items = new Map<string, Asignacion>();
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findActiveByAlumno(alumnoId: string) {
    for (const a of this.items.values()) {
      if (a.alumnoId === alumnoId && a.estado === 'ACTIVA') return a;
    }
    return null;
  }
  async save(a: Asignacion) {
    this.items.set(a.id, a);
    return a;
  }
  async saveReplacingActive(nueva: Asignacion, anterior?: Asignacion | null) {
    if (anterior) this.items.set(anterior.id, anterior);
    this.items.set(nueva.id, nueva);
    return nueva;
  }
  async finalizeActiveByAlumnoAndAsignador(
    alumnoId: string,
    asignadorId: string,
    fechaFin: string,
  ) {
    for (const a of this.items.values()) {
      if (
        a.alumnoId === alumnoId &&
        a.asignadorId === asignadorId &&
        a.estado === 'ACTIVA'
      ) {
        a.finalizar(fechaFin);
      }
    }
  }
}

class MemUserRepo implements IUsuarioRepository {
  items = new Map<string, Usuario>();
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findByIds(ids: string[]) {
    return ids.map((id) => this.items.get(id)).filter((u): u is Usuario => !!u);
  }
  async findByEmail(email: string) {
    for (const u of this.items.values()) {
      if (u.email === email.trim().toLowerCase()) return u;
    }
    return null;
  }
  async save(u: Usuario) {
    this.items.set(u.id, u);
    return u;
  }
}

class MemRutinaRepo implements IRutinaRepository {
  items = new Map<string, Rutina>();
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findByCreador(c: string) {
    return Array.from(this.items.values()).filter((r) => r.creadorId === c);
  }
  async save(r: Rutina) {
    this.items.set(r.id, r);
    return r;
  }
  async hasAnyAssignment() {
    return false;
  }
  async countActiveAssignments() {
    return new Map<string, number>();
  }
  async hasStudentExecutedRoutine() {
    return false;
  }
}

describe('Vínculos y Asignaciones (US-10..US-14, RN-11..RN-15, RN-28..RN-32)', () => {
  let vinculoRepo: MemVinculoRepo;
  let asigRepo: MemAsignacionRepo;
  let userRepo: MemUserRepo;
  let rutinaRepo: MemRutinaRepo;
  let solicitar: SolicitarVinculoUseCase;
  let aceptar: AceptarVinculoUseCase;
  let finalizar: FinalizarVinculoUseCase;
  let asignar: AsignarRutinaUseCase;
  let trainerAuth: AuthenticatedUser;
  let studentAuth: AuthenticatedUser;
  let dualAuth: AuthenticatedUser;
  let rutinaTrainer: Rutina;
  let rutinaDual: Rutina;

  beforeEach(async () => {
    vinculoRepo = new MemVinculoRepo();
    asigRepo = new MemAsignacionRepo();
    userRepo = new MemUserRepo();
    rutinaRepo = new MemRutinaRepo();

    const trainer = Usuario.crear({
      nombre: 'Laura',
      apellido: 'Benítez',
      fechaNacimiento: '1988-01-01',
      email: 'laura@demo.com',
      passwordHash: 'h',
      roles: ['ENTRENADOR'],
    });
    const student = Usuario.crear({
      nombre: 'Martín',
      apellido: 'Gómez',
      fechaNacimiento: '1996-01-01',
      email: 'martin@demo.com',
      passwordHash: 'h',
      roles: ['ALUMNO'],
    });
    const dual = Usuario.crear({
      nombre: 'Sofía',
      apellido: 'Ruiz',
      fechaNacimiento: '1993-01-01',
      email: 'sofia@demo.com',
      passwordHash: 'h',
      roles: ['ENTRENADOR', 'ALUMNO'],
    });
    await userRepo.save(trainer);
    await userRepo.save(student);
    await userRepo.save(dual);

    trainerAuth = {
      id: trainer.id,
      email: trainer.email,
      roles: trainer.roles,
      jti: '1',
    };
    studentAuth = {
      id: student.id,
      email: student.email,
      roles: student.roles,
      jti: '2',
    };
    dualAuth = { id: dual.id, email: dual.email, roles: dual.roles, jti: '3' };

    rutinaTrainer = Rutina.crear({
      nombre: 'Fuerza',
      creadorId: trainer.id,
      dias: [
        {
          nombre: 'Día A',
          orden: 1,
          detalles: [
            { ejercicioId: 'e1', orden: 1, series: 3, repeticionesObjetivo: 8 },
          ],
        },
      ],
    });
    rutinaDual = Rutina.crear({
      nombre: 'Propia',
      creadorId: dual.id,
      dias: [
        {
          nombre: 'Día 1',
          orden: 1,
          detalles: [
            {
              ejercicioId: 'e1',
              orden: 1,
              series: 3,
              repeticionesObjetivo: 10,
            },
          ],
        },
      ],
    });
    await rutinaRepo.save(rutinaTrainer);
    await rutinaRepo.save(rutinaDual);

    solicitar = new SolicitarVinculoUseCase(vinculoRepo, userRepo);
    aceptar = new AceptarVinculoUseCase(vinculoRepo);
    finalizar = new FinalizarVinculoUseCase(vinculoRepo, asigRepo);
    asignar = new AsignarRutinaUseCase(
      asigRepo,
      rutinaRepo,
      vinculoRepo,
      userRepo,
    );
  });

  it('RN-12, RN-29, RN-30 y RN-31: flujo completo solicitar, aceptar, asignar y finalizar vínculo', async () => {
    // Sin vínculo activo no puede asignar (RN-12)
    await expect(
      asignar.execute(trainerAuth, {
        alumnoId: studentAuth.id,
        rutinaId: rutinaTrainer.id,
        fechaInicio: '2026-12-01',
      }),
    ).rejects.toThrow(DomainForbiddenError);

    const v = await solicitar.execute(trainerAuth, 'martin@demo.com');
    expect(v.estado).toBe('PENDIENTE');

    // No se puede duplicar vínculo pendiente (RN-29)
    await expect(
      solicitar.execute(trainerAuth, 'martin@demo.com'),
    ).rejects.toThrow(DomainConflictError);

    // El entrenador no puede aceptar su propia solicitud (RN-30)
    await expect(aceptar.execute(trainerAuth, v.id)).rejects.toThrow(
      DomainForbiddenError,
    );

    const activo = await aceptar.execute(studentAuth, v.id);
    expect(activo.estado).toBe('ACTIVO');

    const a1 = await asignar.execute(trainerAuth, {
      alumnoId: studentAuth.id,
      rutinaId: rutinaTrainer.id,
      fechaInicio: '2026-12-01',
    });
    expect(a1.estado).toBe('ACTIVA');

    // Al finalizar el vínculo se finaliza la asignación dependiente (RN-31)
    await finalizar.execute(studentAuth, v.id);
    const activeAfter = await asigRepo.findActiveByAlumno(studentAuth.id);
    expect(activeAfter).toBeNull();
  });

  it('RN-13, RN-14, RN-15 y RN-32: autogestión y reemplazo de asignación activa', async () => {
    await expect(
      asignar.execute(dualAuth, {
        alumnoId: dualAuth.id,
        rutinaId: rutinaDual.id,
        fechaInicio: '2026-12-15',
        fechaFin: '2026-12-01',
      }),
    ).rejects.toThrow(DomainRuleViolationError);

    const a1 = await asignar.execute(dualAuth, {
      alumnoId: dualAuth.id,
      rutinaId: rutinaDual.id,
      fechaInicio: '2026-12-01',
    });
    expect(a1.estado).toBe('ACTIVA');

    const a2 = await asignar.execute(dualAuth, {
      alumnoId: dualAuth.id,
      rutinaId: rutinaDual.id,
      fechaInicio: '2026-12-15',
    });
    expect(a2.reemplazoAnterior).toBe(true);
    expect((await asigRepo.findById(a1.id))?.estado).toBe('FINALIZADA');
  });

  it('ListarVinculosUseCase y ObtenerAsignacionActivaUseCase retornan vistas enriquecidas y validan RN-32/404/403', async () => {
    const ejRepo = new MemEjRepo();
    const ej = Ejercicio.crear({
      id: 'e1',
      nombre: 'Sentadilla',
      grupoMuscular: 'Piernas',
      tipoRegistro: 'PESO_REPS',
      creadorId: trainerAuth.id,
    });
    await ejRepo.save(ej);

    const listarVinculos = new ListarVinculosUseCase(
      vinculoRepo,
      userRepo,
      asigRepo,
      rutinaRepo,
    );
    const obtenerActiva = new ObtenerAsignacionActivaUseCase(
      asigRepo,
      rutinaRepo,
      ejRepo,
      userRepo,
    );

    // No puede solicitar vínculo consigo mismo (RN-32) o con email inexistente
    await expect(solicitar.execute(dualAuth, dualAuth.email)).rejects.toThrow(
      DomainRuleViolationError,
    );
    await expect(
      solicitar.execute(trainerAuth, 'noexiste@demo.com'),
    ).rejects.toThrow(DomainNotFoundError);

    const v = await solicitar.execute(trainerAuth, studentAuth.email);
    await aceptar.execute(studentAuth, v.id);
    await asignar.execute(trainerAuth, {
      alumnoId: studentAuth.id,
      rutinaId: rutinaTrainer.id,
      fechaInicio: '2026-12-01',
    });

    const vistaEntrenador = await listarVinculos.execute(trainerAuth);
    expect(vistaEntrenador.comoEntrenador).toHaveLength(1);
    expect(vistaEntrenador.comoEntrenador[0].rutinaActivaNombre).toBe('Fuerza');

    const vistaAlumno = await listarVinculos.execute(studentAuth);
    expect(vistaAlumno.comoAlumno).toHaveLength(1);
    expect(vistaAlumno.comoAlumno[0].entrenadorNombre).toBe('Laura Benítez');

    const resActiva = await obtenerActiva.execute(studentAuth);
    expect(resActiva.activa?.rutina.nombre).toBe('Fuerza');
    expect(
      resActiva.activa?.rutina.versionVigente.dias[0].detalles[0]
        .ejercicioNombre,
    ).toBe('Sentadilla');

    await expect(obtenerActiva.execute(trainerAuth)).rejects.toThrow(
      DomainForbiddenError,
    );

    // Dual sin asignación activa devuelve activa: null
    const sinActiva = await obtenerActiva.execute(dualAuth);
    expect(sinActiva.activa).toBeNull();
  });
});
