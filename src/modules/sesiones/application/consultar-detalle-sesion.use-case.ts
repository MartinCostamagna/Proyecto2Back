import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  DomainForbiddenError,
  DomainNotFoundError,
} from '../../../common/domain/domain-error';
import {
  EJERCICIO_REPOSITORY,
  IEjercicioRepository,
} from '../../ejercicios/domain/ejercicio.repository';
import {
  IRutinaRepository,
  RUTINA_REPOSITORY,
} from '../../rutinas/domain/rutina.repository';
import {
  IUsuarioRepository,
  USUARIO_REPOSITORY,
} from '../../usuarios/domain/usuario.repository';
import {
  IVinculoRepository,
  VINCULO_REPOSITORY,
} from '../../vinculos/domain/vinculo.repository';
import {
  ISesionRepository,
  SESION_REPOSITORY,
} from '../domain/sesion.repository';

@Injectable()
export class ConsultarDetalleSesionUseCase {
  constructor(
    @Inject(SESION_REPOSITORY)
    private readonly sesionRepo: ISesionRepository,
    @Inject(VINCULO_REPOSITORY)
    private readonly vinculoRepo: IVinculoRepository,
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
    @Inject(RUTINA_REPOSITORY)
    private readonly rutinaRepo: IRutinaRepository,
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: IUsuarioRepository,
  ) {}

  async execute(actor: AuthenticatedUser, sesionId: string) {
    const sesion = await this.sesionRepo.findById(sesionId);
    if (!sesion) {
      throw new DomainNotFoundError('Sesión de entrenamiento no encontrada.');
    }

    if (sesion.alumnoId !== actor.id) {
      if (!actor.roles.includes('ENTRENADOR')) {
        throw new DomainForbiddenError(
          'No tiene permisos para ver esta sesión (RN-27).',
        );
      }
      const vinculado = await this.vinculoRepo.hasActiveLink(
        actor.id,
        sesion.alumnoId,
      );
      if (!vinculado) {
        throw new DomainForbiddenError(
          'Solo puede consultar sesiones de alumnos con vínculo activo (RN-27, US-21).',
        );
      }
    }

    const extraIds = sesion.obtenerEjerciciosNoPrevistosIds();
    const allExerciseIds = Array.from(
      new Set([...sesion.planificados.map((p) => p.ejercicioId), ...extraIds]),
    );

    const [ejercicios, rutina, alumno] = await Promise.all([
      this.ejercicioRepo.findByIds(allExerciseIds),
      this.rutinaRepo.findById(sesion.rutinaId),
      this.usuarioRepo.findById(sesion.alumnoId),
    ]);

    const ejMap = new Map(ejercicios.map((e) => [e.id, e]));

    const comparacionPlanificados = sesion.planificados.map((p) => {
      const ej = ejMap.get(p.ejercicioId);
      const series = sesion.series
        .filter((s) => s.ejercicioId === p.ejercicioId)
        .sort((a, b) => a.numeroSerie - b.numeroSerie);

      return {
        ejercicioId: p.ejercicioId,
        ejercicioNombre: ej?.nombre ?? 'Ejercicio',
        tipoRegistro: ej?.tipoRegistro ?? 'PESO_REPS',
        ejercicioEstado: ej?.estado ?? 'ACTIVO',
        esNoPrevisto: false,
        orden: p.orden,
        planificado: {
          seriesObjetivo: p.seriesObjetivo,
          repeticionesObjetivo: p.repeticionesObjetivo,
          rpe: p.rpe,
          cargaSugerida: p.cargaSugerida,
        },
        seriesEjecutadas: series,
      };
    });

    const comparacionNoPrevistos = extraIds.map((ejId) => {
      const ej = ejMap.get(ejId);
      const series = sesion.series
        .filter((s) => s.ejercicioId === ejId)
        .sort((a, b) => a.numeroSerie - b.numeroSerie);

      return {
        ejercicioId: ejId,
        ejercicioNombre: ej?.nombre ?? 'Ejercicio',
        tipoRegistro: ej?.tipoRegistro ?? 'PESO_REPS',
        ejercicioEstado: ej?.estado ?? 'ACTIVO',
        esNoPrevisto: true,
        orden: null,
        planificado: null,
        seriesEjecutadas: series,
      };
    });

    const seriesPlanTotal = sesion.planificados.reduce(
      (acc, p) => acc + p.seriesObjetivo,
      0,
    );
    const seriesPlanCumplidas = sesion.planificados.reduce((acc, p) => {
      const count = sesion.series.filter(
        (s) => s.ejercicioId === p.ejercicioId,
      ).length;
      return acc + Math.min(p.seriesObjetivo, count);
    }, 0);

    return {
      id: sesion.id,
      alumnoId: sesion.alumnoId,
      alumnoNombre: alumno?.nombreCompleto ?? 'Alumno',
      rutinaId: sesion.rutinaId,
      rutinaNombre: rutina?.nombre ?? 'Rutina',
      numeroVersion: sesion.numeroVersion,
      diaNombre: sesion.diaNombre,
      fechaInicio: sesion.fechaInicio,
      fechaFin: sesion.fechaFin,
      estado: sesion.estado,
      resumen: {
        seriesPlanCumplidas,
        seriesPlanTotal,
        seriesTotales: sesion.series.length,
        ejerciciosNoPrevistos: extraIds.length,
        volumenTotalKg: sesion.volumenTotalKg(),
      },
      comparacion: [...comparacionPlanificados, ...comparacionNoPrevistos],
    };
  }
}
