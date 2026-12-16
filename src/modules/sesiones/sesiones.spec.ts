import {
  DomainConflictError,
  DomainForbiddenError,
  DomainNotFoundError,
  DomainRuleViolationError,
} from '../../common/domain/domain-error';
import { AuthenticatedUser } from '../../common/domain/authenticated-user';
import { Asignacion } from '../asignaciones/domain/asignacion.entity';
import { IAsignacionRepository } from '../asignaciones/domain/asignacion.repository';
import { Ejercicio } from '../ejercicios/domain/ejercicio.entity';
import { IEjercicioRepository } from '../ejercicios/domain/ejercicio.repository';
import { Rutina } from '../rutinas/domain/rutina.entity';
import { IRutinaRepository } from '../rutinas/domain/rutina.repository';
import { Usuario } from '../usuarios/domain/usuario.entity';
import { IUsuarioRepository } from '../usuarios/domain/usuario.repository';
import { IVinculoRepository } from '../vinculos/domain/vinculo.repository';
import { ConsultarDetalleSesionUseCase } from './application/consultar-detalle-sesion.use-case';
import { ConsultarHistorialSesionesUseCase } from './application/consultar-historial-sesiones.use-case';
import { EditarSerieUseCase } from './application/editar-serie.use-case';
import { EliminarSerieUseCase } from './application/eliminar-serie.use-case';
import { FinalizarSesionUseCase } from './application/finalizar-sesion.use-case';
import { IniciarSesionEntrenamientoUseCase } from './application/iniciar-sesion-entrenamiento.use-case';
import { ObtenerSesionEnCursoUseCase } from './application/obtener-sesion-en-curso.use-case';
import { RegistrarSerieUseCase } from './application/registrar-serie.use-case';
import { SesionEntrenamiento } from './domain/sesion.entity';
import { ISesionRepository } from './domain/sesion.repository';

class MemSesionRepo implements ISesionRepository {
  items = new Map<string, SesionEntrenamiento>();
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findInProgressByAlumno(a: string) {
    for (const s of this.items.values()) {
      if (s.alumnoId === a && s.estaEnCurso()) return s;
    }
    return null;
  }
  async findByAlumno(a: string) {
    return Array.from(this.items.values()).filter((s) => s.alumnoId === a);
  }
  async findFinishedByAlumno(a: string) {
    return Array.from(this.items.values()).filter(
      (s) => s.alumnoId === a && s.estaFinalizada(),
    );
  }
  async save(s: SesionEntrenamiento) {
    this.items.set(s.id, s);
    return s;
  }
}

class MemAsigRepo implements IAsignacionRepository {
  active: Asignacion | null = null;
  async findById(id: string) {
    return this.active?.id === id ? this.active : null;
  }
  async findActiveByAlumno(a: string) {
    return this.active && this.active.alumnoId === a ? this.active : null;
  }
  async save(a: Asignacion) {
    this.active = a;
    return a;
  }
  async saveReplacingActive(nueva: Asignacion) {
    this.active = nueva;
    return nueva;
  }
  async finalizeActiveByAlumnoAndAsignador() {}
}

class MemRutRepo implements IRutinaRepository {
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

class MemUserRepo implements IUsuarioRepository {
  items = new Map<string, Usuario>();
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async findByIds(ids: string[]) {
    return ids.map((id) => this.items.get(id)).filter((u): u is Usuario => !!u);
  }
  async findByEmail() {
    return null;
  }
  async save(u: Usuario) {
    this.items.set(u.id, u);
    return u;
  }
}

class MemVincRepo implements IVinculoRepository {
  active = false;
  async findById() {
    return null;
  }
  async findPendingOrActive() {
    return null;
  }
  async hasActiveLink() {
    return this.active;
  }
  async findByEntrenador() {
    return [];
  }
  async findByAlumno() {
    return [];
  }
  async save(v: never) {
    return v;
  }
}

describe('Sesiones de Entrenamiento (US-15..US-21, RN-18..RN-25, RN-35..RN-38, RN-45..RN-46)', () => {
  const ejPeso = Ejercicio.crear({
    nombre: 'Press de banca',
    grupoMuscular: 'Pecho',
    tipoRegistro: 'PESO_REPS',
    creadorId: 'trainer-1',
  });
  const ejTiempo = Ejercicio.crear({
    nombre: 'Plancha',
    grupoMuscular: 'Core',
    tipoRegistro: 'TIEMPO',
    creadorId: 'trainer-1',
  });
  const ejExtra = Ejercicio.crear({
    nombre: 'Curl de bíceps',
    grupoMuscular: 'Brazos',
    tipoRegistro: 'PESO_REPS',
    creadorId: 'trainer-1',
  });
  const ejBaja = Ejercicio.crear({
    nombre: 'Obsoleto',
    grupoMuscular: 'Pecho',
    tipoRegistro: 'PESO_REPS',
    creadorId: 'trainer-1',
  });
  ejBaja.darDeBaja();

  const rutina = Rutina.crear({
    nombre: 'Torso',
    creadorId: 'trainer-1',
    dias: [
      {
        nombre: 'Día A',
        orden: 1,
        detalles: [
          {
            ejercicioId: ejPeso.id,
            orden: 1,
            series: 3,
            repeticionesObjetivo: 8,
            rpe: 8,
            cargaSugerida: 60,
          },
          {
            ejercicioId: ejTiempo.id,
            orden: 2,
            series: 2,
            repeticionesObjetivo: 45,
          },
        ],
      },
    ],
  });

  it('RN-35, RN-36 y RN-25: copia la prescripción al iniciar y es inmune a ediciones futuras de la rutina', () => {
    const vigente = rutina.obtenerVersionVigente();
    const sesion = SesionEntrenamiento.iniciar({
      alumnoId: 'alumno-1',
      asignacionId: 'asig-1',
      rutinaId: rutina.id,
      versionRutinaId: vigente.id,
      numeroVersion: vigente.numeroVersion,
      dia: vigente.dias[0],
    });

    expect(sesion.planificados.length).toBe(2);
    expect(sesion.planificados[0].seriesObjetivo).toBe(3);

    // Editar la rutina después no altera los Ejercicios Planificados de la sesión
    rutina.editar({
      actorId: 'trainer-1',
      nombre: 'Torso v2',
      yaFueAsignada: true,
      dias: [
        {
          nombre: 'Día A',
          orden: 1,
          detalles: [
            {
              ejercicioId: ejPeso.id,
              orden: 1,
              series: 10,
              repeticionesObjetivo: 12,
            },
          ],
        },
      ],
    });

    expect(sesion.planificados[0].seriesObjetivo).toBe(3);
  });

  it('RN-21, RN-22, RN-23, RN-45 y RN-46: valida series, soporta ejercicios no previstos y renumera al eliminar', () => {
    const vigente = rutina.obtenerVersionVigente();
    const sesion = SesionEntrenamiento.iniciar({
      alumnoId: 'alumno-1',
      asignacionId: 'asig-1',
      rutinaId: rutina.id,
      versionRutinaId: vigente.id,
      numeroVersion: vigente.numeroVersion,
      dia: vigente.dias[0],
    });

    // Rechaza peso negativo o repeticiones <= 0 (RN-22)
    expect(() =>
      sesion.registrarSerie('alumno-1', ejPeso, {
        pesoKg: -5,
        repeticiones: 8,
      }),
    ).toThrow(DomainRuleViolationError);
    expect(() =>
      sesion.registrarSerie('alumno-1', ejPeso, {
        pesoKg: 60,
        repeticiones: 0,
      }),
    ).toThrow(DomainRuleViolationError);

    // Rechaza ejercicio dado de baja (RN-04, RN-45)
    expect(() =>
      sesion.registrarSerie('alumno-1', ejBaja, {
        pesoKg: 20,
        repeticiones: 10,
      }),
    ).toThrow(DomainRuleViolationError);

    const s1 = sesion.registrarSerie('alumno-1', ejPeso, {
      pesoKg: 65,
      repeticiones: 10,
    });
    const s2 = sesion.registrarSerie('alumno-1', ejPeso, {
      pesoKg: 70,
      repeticiones: 6,
    });
    expect(s1.numeroSerie).toBe(1);
    expect(s2.numeroSerie).toBe(2);

    sesion.eliminarSerie('alumno-1', s1.id);
    expect(sesion.series.find((x) => x.id === s2.id)?.numeroSerie).toBe(1);

    // Ejercicio no previsto (RN-45, RN-46)
    sesion.registrarSerie('alumno-1', ejExtra, {
      pesoKg: 14,
      repeticiones: 12,
    });
    expect(sesion.obtenerEjerciciosNoPrevistosIds()).toEqual([ejExtra.id]);
  });

  it('RN-20 y RN-24: finalizar sesión es irreversible e impide modificaciones posteriores', () => {
    const inicio = new Date('2026-12-15T18:00:00Z');
    const vigente = rutina.obtenerVersionVigente();
    const sesion = SesionEntrenamiento.iniciar({
      alumnoId: 'alumno-1',
      asignacionId: 'asig-1',
      rutinaId: rutina.id,
      versionRutinaId: vigente.id,
      numeroVersion: vigente.numeroVersion,
      dia: vigente.dias[0],
      fechaInicio: inicio,
    });

    expect(() =>
      sesion.finalizar('alumno-1', new Date('2026-12-15T17:00:00Z')),
    ).toThrow(DomainRuleViolationError);

    sesion.finalizar('alumno-1', new Date('2026-12-15T19:00:00Z'));
    expect(sesion.estaFinalizada()).toBe(true);

    expect(() =>
      sesion.registrarSerie('alumno-1', ejPeso, {
        pesoKg: 60,
        repeticiones: 8,
      }),
    ).toThrow(DomainConflictError);
  });

  it('Casos de uso de sesiones: iniciar, registrar TIEMPO y peso corporal (0 kg), editar, eliminar, finalizar, historial y detalle (RN-18..23, RN-29)', async () => {
    const sesRepo = new MemSesionRepo();
    const asigRepo = new MemAsigRepo();
    const rutRepo = new MemRutRepo();
    const ejRepo = new MemEjRepo();
    const userRepo = new MemUserRepo();
    const vincRepo = new MemVincRepo();

    await ejRepo.save(ejPeso);
    await ejRepo.save(ejTiempo);
    await ejRepo.save(ejExtra);
    await rutRepo.save(rutina);

    const stUser = Usuario.crear({
      id: 'alumno-1',
      nombre: 'Martín',
      apellido: 'Gómez',
      fechaNacimiento: '1996-01-01',
      email: 'm@demo.com',
      passwordHash: 'h',
      roles: ['ALUMNO'],
    });
    await userRepo.save(stUser);

    const alumnoAuth: AuthenticatedUser = {
      id: 'alumno-1',
      email: 'm@demo.com',
      roles: ['ALUMNO'],
      jti: 'j1',
    };
    const trainerAuth: AuthenticatedUser = {
      id: 'trainer-1',
      email: 't@demo.com',
      roles: ['ENTRENADOR'],
      jti: 'j2',
    };

    const iniciarUC = new IniciarSesionEntrenamientoUseCase(
      sesRepo,
      asigRepo,
      rutRepo,
    );
    const enCursoUC = new ObtenerSesionEnCursoUseCase(sesRepo, ejRepo, rutRepo);
    const registrarUC = new RegistrarSerieUseCase(sesRepo, ejRepo);
    const editarUC = new EditarSerieUseCase(sesRepo, ejRepo);
    const eliminarUC = new EliminarSerieUseCase(sesRepo);
    const finalizarUC = new FinalizarSesionUseCase(sesRepo);
    const historialUC = new ConsultarHistorialSesionesUseCase(
      sesRepo,
      vincRepo,
      rutRepo,
    );
    const detalleUC = new ConsultarDetalleSesionUseCase(
      sesRepo,
      vincRepo,
      ejRepo,
      rutRepo,
      userRepo,
    );

    const diaId = rutina.obtenerVersionVigente().dias[0].id;

    // Sin asignación activa -> error RN-18
    await expect(iniciarUC.execute(alumnoAuth, diaId)).rejects.toThrow(
      DomainRuleViolationError,
    );

    await asigRepo.save(
      Asignacion.crear({
        alumnoId: 'alumno-1',
        rutinaId: rutina.id,
        asignadorId: 'trainer-1',
        fechaInicio: '2026-12-01',
      }),
    );

    const sesion = await iniciarUC.execute(alumnoAuth, diaId);
    expect(sesion.estado).toBe('EN_CURSO');

    // No puede iniciar segunda sesión en curso (RN-19)
    await expect(iniciarUC.execute(alumnoAuth, diaId)).rejects.toThrow(
      DomainConflictError,
    );

    // Registrar serie TIEMPO (fuerza pesoKg = 0) y serie PESO_REPS con 0 kg (peso corporal)
    const serieTiempo = await registrarUC.execute(alumnoAuth, sesion.id, {
      pesoKg: 99,
      repeticiones: 45,
      ejercicioId: ejTiempo.id,
    });
    expect(serieTiempo.pesoKg).toBe(0);

    const seriePeso = await registrarUC.execute(alumnoAuth, sesion.id, {
      ejercicioId: ejPeso.id,
      pesoKg: 0,
      repeticiones: 12,
    });
    expect(seriePeso.pesoKg).toBe(0);

    const editada = await editarUC.execute(
      alumnoAuth,
      sesion.id,
      seriePeso.id,
      { pesoKg: 60, repeticiones: 10 },
    );
    expect(editada.pesoKg).toBe(60);

    const active = await enCursoUC.execute(alumnoAuth);
    expect(active.sesion?.series).toHaveLength(2);

    await eliminarUC.execute(alumnoAuth, sesion.id, serieTiempo.id);
    await finalizarUC.execute(alumnoAuth, sesion.id);

    expect((await enCursoUC.execute(alumnoAuth)).sesion).toBeNull();

    const hist = await historialUC.execute(alumnoAuth);
    expect(hist).toHaveLength(1);
    expect(hist[0].volumenTotalKg).toBe(600);

    // Entrenador sin vínculo rechazado (RN-29) y con vínculo autorizado
    await expect(detalleUC.execute(trainerAuth, sesion.id)).rejects.toThrow(
      DomainForbiddenError,
    );
    vincRepo.active = true;
    const det = await detalleUC.execute(trainerAuth, sesion.id);
    expect(det.alumnoNombre).toBe('Martín Gómez');

    await expect(detalleUC.execute(alumnoAuth, 'no-existe')).rejects.toThrow(
      DomainNotFoundError,
    );

    // Errores 403/404/400 en los casos de uso de sesión y series
    await expect(iniciarUC.execute(trainerAuth, diaId)).rejects.toThrow(
      DomainForbiddenError,
    );
    await expect(enCursoUC.execute(trainerAuth)).rejects.toThrow(
      DomainForbiddenError,
    );
    await expect(
      registrarUC.execute(alumnoAuth, 'no-existe', {
        ejercicioId: ejPeso.id,
        pesoKg: 50,
        repeticiones: 8,
      }),
    ).rejects.toThrow(DomainNotFoundError);
    await expect(
      registrarUC.execute(alumnoAuth, sesion.id, {
        ejercicioId: 'no-existe',
        pesoKg: 50,
        repeticiones: 8,
      }),
    ).rejects.toThrow(DomainNotFoundError);
    await expect(
      editarUC.execute(alumnoAuth, 'no-existe', 's1', {
        pesoKg: 50,
        repeticiones: 8,
      }),
    ).rejects.toThrow(DomainNotFoundError);
    await expect(
      editarUC.execute(alumnoAuth, sesion.id, 'serie-inexistente', {
        pesoKg: 50,
        repeticiones: 8,
      }),
    ).rejects.toThrow(DomainNotFoundError);
    await expect(
      eliminarUC.execute(alumnoAuth, 'no-existe', 's1'),
    ).rejects.toThrow(DomainNotFoundError);
    await expect(finalizarUC.execute(alumnoAuth, 'no-existe')).rejects.toThrow(
      DomainNotFoundError,
    );
    await expect(historialUC.execute(trainerAuth)).rejects.toThrow(
      DomainForbiddenError,
    );
    vincRepo.active = false;
    await expect(historialUC.execute(trainerAuth, 'alumno-1')).rejects.toThrow(
      DomainForbiddenError,
    );
    vincRepo.active = true;
    expect(await historialUC.execute(trainerAuth, 'alumno-1')).toHaveLength(1);
  });
});
