import {
  DomainConflictError,
  DomainRuleViolationError,
} from '../../common/domain/domain-error';
import { Ejercicio } from '../ejercicios/domain/ejercicio.entity';
import { Rutina } from '../rutinas/domain/rutina.entity';
import { SesionEntrenamiento } from './domain/sesion.entity';

describe('Sesiones de Entrenamiento (US-15..US-21, RN-16..RN-23, RN-33..RN-36, RN-43..RN-44)', () => {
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

  it('RN-33, RN-34 y RN-23: copia la prescripción al iniciar y es inmune a ediciones futuras de la rutina', () => {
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

  it('RN-19, RN-20, RN-21, RN-43 y RN-44: valida series, soporta ejercicios no previstos y renumera al eliminar', () => {
    const vigente = rutina.obtenerVersionVigente();
    const sesion = SesionEntrenamiento.iniciar({
      alumnoId: 'alumno-1',
      asignacionId: 'asig-1',
      rutinaId: rutina.id,
      versionRutinaId: vigente.id,
      numeroVersion: vigente.numeroVersion,
      dia: vigente.dias[0],
    });

    // Rechaza peso negativo o repeticiones <= 0 (RN-20)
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

    // Rechaza ejercicio dado de baja (RN-04, RN-43)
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

    // Ejercicio no previsto (RN-43, RN-44)
    sesion.registrarSerie('alumno-1', ejExtra, {
      pesoKg: 14,
      repeticiones: 12,
    });
    expect(sesion.obtenerEjerciciosNoPrevistosIds()).toEqual([ejExtra.id]);
  });

  it('RN-18 y RN-22: finalizar sesión es irreversible e impide modificaciones posteriores', () => {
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
});
