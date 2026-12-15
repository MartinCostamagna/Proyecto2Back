import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { DomainForbiddenError } from '../../../common/domain/domain-error';
import {
  IRutinaRepository,
  RUTINA_REPOSITORY,
} from '../../rutinas/domain/rutina.repository';
import {
  IVinculoRepository,
  VINCULO_REPOSITORY,
} from '../../vinculos/domain/vinculo.repository';
import {
  ISesionRepository,
  SESION_REPOSITORY,
} from '../domain/sesion.repository';

@Injectable()
export class ConsultarHistorialSesionesUseCase {
  constructor(
    @Inject(SESION_REPOSITORY)
    private readonly sesionRepo: ISesionRepository,
    @Inject(VINCULO_REPOSITORY)
    private readonly vinculoRepo: IVinculoRepository,
    @Inject(RUTINA_REPOSITORY)
    private readonly rutinaRepo: IRutinaRepository,
  ) {}

  async execute(actor: AuthenticatedUser, alumnoIdParam?: string) {
    const targetAlumnoId = alumnoIdParam || actor.id;

    if (targetAlumnoId === actor.id) {
      if (!actor.roles.includes('ALUMNO')) {
        throw new DomainForbiddenError(
          'No posee el rol de alumno para consultar historial propio.',
        );
      }
    } else {
      if (!actor.roles.includes('ENTRENADOR')) {
        throw new DomainForbiddenError(
          'Solo un entrenador con vínculo activo puede consultar el historial de otro alumno (RN-27).',
        );
      }
      const vinculado = await this.vinculoRepo.hasActiveLink(
        actor.id,
        targetAlumnoId,
      );
      if (!vinculado) {
        throw new DomainForbiddenError(
          'Solo puede consultar el historial de alumnos con vínculo activo (RN-27, US-20).',
        );
      }
    }

    const sesiones = await this.sesionRepo.findByAlumno(targetAlumnoId);
    const rutinaIds = Array.from(new Set(sesiones.map((s) => s.rutinaId)));
    const rutinas = await Promise.all(
      rutinaIds.map((id) => this.rutinaRepo.findById(id)),
    );
    const rutinaMap = new Map(
      rutinas.filter((r) => r !== null).map((r) => [r.id, r.nombre]),
    );

    return sesiones.map((s) => ({
      id: s.id,
      alumnoId: s.alumnoId,
      rutinaId: s.rutinaId,
      rutinaNombre: rutinaMap.get(s.rutinaId) ?? 'Rutina',
      numeroVersion: s.numeroVersion,
      diaNombre: s.diaNombre,
      fechaInicio: s.fechaInicio,
      fechaFin: s.fechaFin,
      estado: s.estado,
      totalSeries: s.series.length,
      volumenTotalKg: s.volumenTotalKg(),
      cantidadNoPrevistos: s.obtenerEjerciciosNoPrevistosIds().length,
    }));
  }
}
