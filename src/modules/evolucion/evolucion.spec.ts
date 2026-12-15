import {
  DomainForbiddenError,
  DomainNotFoundError,
} from '../../common/domain/domain-error';
import { AuthenticatedUser } from '../../common/domain/authenticated-user';
import { Ejercicio } from '../ejercicios/domain/ejercicio.entity';
import { IEjercicioRepository } from '../ejercicios/domain/ejercicio.repository';
import { Rutina } from '../rutinas/domain/rutina.entity';
import { SesionEntrenamiento } from '../sesiones/domain/sesion.entity';
import { ISesionRepository } from '../sesiones/domain/sesion.repository';
import { IVinculoRepository } from '../vinculos/domain/vinculo.repository';
import { ConsultarEvolucionUseCase } from './application/consultar-evolucion.use-case';
import { ListarEjerciciosEvolucionUseCase } from './application/listar-ejercicios-evolucion.use-case';
import { CalculadorEvolucionService } from './domain/calculador-evolucion.service';
import { EpleyFormula1RM } from './domain/epley-formula-1rm';

class MemSesionRepo implements ISesionRepository {
  items: SesionEntrenamiento[] = [];
  async findById(id: string) {
    return this.items.find((s) => s.id === id) ?? null;
  }
  async findInProgressByAlumno(a: string) {
    return this.items.find((s) => s.alumnoId === a && s.estaEnCurso()) ?? null;
  }
  async findByAlumno(a: string) {
    return this.items.filter((s) => s.alumnoId === a);
  }
  async findFinishedByAlumno(a: string) {
    return this.items.filter((s) => s.alumnoId === a && s.estaFinalizada());
  }
  async save(s: SesionEntrenamiento) {
    this.items.push(s);
    return s;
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

describe('Evolución y Métricas (US-22, US-23, RN-24..RN-27)', () => {
  const formula = new EpleyFormula1RM();
  const calculador = new CalculadorEvolucionService(formula);

  it('RN-24, RN-25 y RN-26: ignora sesiones en curso, calcula Epley hasta 12 reps y detecta PRs', () => {
    const ej = Ejercicio.crear({
      nombre: 'Press de banca',
      grupoMuscular: 'Pecho',
      tipoRegistro: 'PESO_REPS',
      creadorId: 't1',
    });
    const rutina = Rutina.crear({
      nombre: 'Base',
      creadorId: 't1',
      dias: [
        {
          nombre: 'A',
          orden: 1,
          detalles: [
            {
              ejercicioId: ej.id,
              orden: 1,
              series: 3,
              repeticionesObjetivo: 8,
            },
          ],
        },
      ],
    });
    const dia = rutina.obtenerVersionVigente().dias[0];

    const s1 = SesionEntrenamiento.iniciar({
      alumnoId: 'a1',
      asignacionId: 'as1',
      rutinaId: rutina.id,
      versionRutinaId: rutina.obtenerVersionVigente().id,
      numeroVersion: 1,
      dia,
      fechaInicio: new Date('2026-12-01T18:00:00Z'),
    });
    s1.registrarSerie('a1', ej, { pesoKg: 60, repeticiones: 10 }); // 1RM = 80
    s1.finalizar('a1', new Date('2026-12-01T19:00:00Z'));

    const s2 = SesionEntrenamiento.iniciar({
      alumnoId: 'a1',
      asignacionId: 'as1',
      rutinaId: rutina.id,
      versionRutinaId: rutina.obtenerVersionVigente().id,
      numeroVersion: 1,
      dia,
      fechaInicio: new Date('2026-12-08T18:00:00Z'),
    });
    // 15 reps > 12 no entra al cálculo de Epley (RN-25), pero carga 70 supera carga máxima (RN-26)
    s2.registrarSerie('a1', ej, { pesoKg: 50, repeticiones: 15 });
    s2.registrarSerie('a1', ej, { pesoKg: 70, repeticiones: 5 }); // 1RM = 81.7 -> PR
    s2.finalizar('a1', new Date('2026-12-08T19:00:00Z'));

    const sEnCurso = SesionEntrenamiento.iniciar({
      alumnoId: 'a1',
      asignacionId: 'as1',
      rutinaId: rutina.id,
      versionRutinaId: rutina.obtenerVersionVigente().id,
      numeroVersion: 1,
      dia,
      fechaInicio: new Date('2026-12-15T18:00:00Z'),
    });
    sEnCurso.registrarSerie('a1', ej, { pesoKg: 120, repeticiones: 5 }); // no finalizada -> ignorada (RN-24)

    const res = calculador.calcular(ej, [s1, s2, sEnCurso]);
    expect(res.resumen.totalSesiones).toBe(2);
    expect(res.resumen.cargaMaximaHistoricaKg).toBe(70);
    expect(res.resumen.maximo1RMEstimadoKg).toBe(81.7);
    expect(res.resumen.totalRecords).toBe(1);
    expect(res.puntos[0].esRecordPersonal).toBe(false);
    expect(res.puntos[1].esRecordPersonal).toBe(true);
  });

  it('RN-27 / US-23: entrenador solo consulta evolución de alumno con vínculo activo', async () => {
    const sesRepo = new MemSesionRepo();
    const ejRepo = new MemEjRepo();
    const vincRepo = new MemVincRepo();
    const ej = Ejercicio.crear({
      nombre: 'Sentadilla',
      grupoMuscular: 'Piernas',
      tipoRegistro: 'PESO_REPS',
      creadorId: 't1',
    });
    await ejRepo.save(ej);

    const useCase = new ConsultarEvolucionUseCase(
      sesRepo,
      ejRepo,
      vincRepo,
      calculador,
    );
    const trainer: AuthenticatedUser = {
      id: 't1',
      email: 't@demo.com',
      roles: ['ENTRENADOR'],
      jti: '1',
    };

    vincRepo.active = false;
    await expect(
      useCase.execute(trainer, { ejercicioId: ej.id, alumnoId: 'a1' }),
    ).rejects.toThrow(DomainForbiddenError);

    vincRepo.active = true;
    const ok = await useCase.execute(trainer, {
      ejercicioId: ej.id,
      alumnoId: 'a1',
    });
    expect(ok.ejercicioId).toBe(ej.id);
  });

  it('ListarEjerciciosEvolucionUseCase, tipo TIEMPO y casos límite de EpleyFormula1RM', async () => {
    expect(formula.calcular(0, 10)).toBeNull();
    expect(formula.calcular(60, 0)).toBeNull();
    expect(formula.calcular(60, 13)).toBeNull();
    expect(formula.calcular(100, 6)).toBe(120);

    const sesRepo = new MemSesionRepo();
    const ejRepo = new MemEjRepo();
    const vincRepo = new MemVincRepo();

    const ejTiempo = Ejercicio.crear({
      nombre: 'Plancha',
      grupoMuscular: 'Core',
      tipoRegistro: 'TIEMPO',
      creadorId: 't1',
    });
    await ejRepo.save(ejTiempo);

    const rutina = Rutina.crear({
      nombre: 'Core',
      creadorId: 't1',
      dias: [
        {
          nombre: 'A',
          orden: 1,
          detalles: [
            {
              ejercicioId: ejTiempo.id,
              orden: 1,
              series: 2,
              repeticionesObjetivo: 45,
            },
          ],
        },
      ],
    });
    const dia = rutina.obtenerVersionVigente().dias[0];

    const s1 = SesionEntrenamiento.iniciar({
      alumnoId: 'a1',
      asignacionId: 'as1',
      rutinaId: rutina.id,
      versionRutinaId: rutina.obtenerVersionVigente().id,
      numeroVersion: 1,
      dia,
      fechaInicio: new Date('2026-12-01T18:00:00Z'),
    });
    s1.registrarSerie('a1', ejTiempo, { repeticiones: 45 });
    s1.finalizar('a1', new Date('2026-12-01T18:30:00Z'));

    const s2 = SesionEntrenamiento.iniciar({
      alumnoId: 'a1',
      asignacionId: 'as1',
      rutinaId: rutina.id,
      versionRutinaId: rutina.obtenerVersionVigente().id,
      numeroVersion: 1,
      dia,
      fechaInicio: new Date('2026-12-08T18:00:00Z'),
    });
    s2.registrarSerie('a1', ejTiempo, { repeticiones: 60 });
    s2.finalizar('a1', new Date('2026-12-08T18:30:00Z'));

    await sesRepo.save(s1);
    await sesRepo.save(s2);

    const listarUC = new ListarEjerciciosEvolucionUseCase(
      sesRepo,
      ejRepo,
      vincRepo,
    );
    const consultarUC = new ConsultarEvolucionUseCase(
      sesRepo,
      ejRepo,
      vincRepo,
      calculador,
    );
    const alumno: AuthenticatedUser = {
      id: 'a1',
      email: 'a1@demo.com',
      roles: ['ALUMNO'],
      jti: '1',
    };

    const lista = await listarUC.execute(alumno);
    expect(lista).toHaveLength(1);
    expect(lista[0].tipoRegistro).toBe('TIEMPO');

    const evolTiempo = await consultarUC.execute(alumno, {
      ejercicioId: ejTiempo.id,
    });
    expect(evolTiempo.resumen.mejorDuracionHistoricaSegundos).toBe(60);
    expect(evolTiempo.resumen.totalRecords).toBe(1);

    await expect(
      consultarUC.execute(alumno, { ejercicioId: 'inexistente' }),
    ).rejects.toThrow(DomainNotFoundError);

    const soloEntrenador: AuthenticatedUser = {
      id: 't1',
      email: 't@demo.com',
      roles: ['ENTRENADOR'],
      jti: '2',
    };
    await expect(listarUC.execute(soloEntrenador)).rejects.toThrow(
      DomainForbiddenError,
    );
    vincRepo.active = false;
    await expect(listarUC.execute(soloEntrenador, 'a1')).rejects.toThrow(
      DomainForbiddenError,
    );
    vincRepo.active = true;
    expect(await listarUC.execute(soloEntrenador, 'a1')).toHaveLength(1);
    expect(await listarUC.execute(soloEntrenador, 'sin-sesiones')).toEqual([]);
  });

  it('Rendimiento: calcula evolución sobre 10.000 series por debajo de 1.500 ms', () => {
    const ej = Ejercicio.crear({
      nombre: 'Sentadilla',
      grupoMuscular: 'Piernas',
      tipoRegistro: 'PESO_REPS',
      creadorId: 't1',
    });
    const rutina = Rutina.crear({
      nombre: 'Volumen',
      creadorId: 't1',
      dias: [
        {
          nombre: 'A',
          orden: 1,
          detalles: [
            {
              ejercicioId: ej.id,
              orden: 1,
              series: 5,
              repeticionesObjetivo: 5,
            },
          ],
        },
      ],
    });
    const vigente = rutina.obtenerVersionVigente();
    const dia = vigente.dias[0];

    const sesiones: SesionEntrenamiento[] = [];
    for (let i = 0; i < 2000; i++) {
      const inicio = new Date(2025, 0, 1 + i, 18, 0, 0);
      const fin = new Date(2025, 0, 1 + i, 19, 0, 0);
      const series = Array.from({ length: 5 }, (_, idx) => ({
        id: `s-${i}-${idx}`,
        ejercicioId: ej.id,
        numeroSerie: idx + 1,
        pesoKg: 80 + ((i + idx) % 40),
        repeticiones: 5 + (idx % 6),
      }));
      sesiones.push(
        SesionEntrenamiento.reconstituir({
          id: `ses-${i}`,
          alumnoId: 'a1',
          asignacionId: 'as1',
          rutinaId: rutina.id,
          versionRutinaId: vigente.id,
          numeroVersion: 1,
          diaRutinaId: dia.id,
          diaNombre: dia.nombre,
          fechaInicio: inicio,
          fechaFin: fin,
          estado: 'FINALIZADA',
          planificados: [],
          series,
        }),
      );
    }

    const t0 = performance.now();
    const res = calculador.calcular(ej, sesiones);
    const elapsedMs = Math.round((performance.now() - t0) * 100) / 100;
    console.info(`[PERF-10K] 10.000 series procesadas en ${elapsedMs} ms`);

    expect(res.resumen.totalSesiones).toBe(2000);
    expect(elapsedMs).toBeLessThan(1500);
  });
});
