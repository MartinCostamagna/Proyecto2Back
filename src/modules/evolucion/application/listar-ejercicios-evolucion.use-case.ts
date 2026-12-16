import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { DomainForbiddenError } from '../../../common/domain/domain-error';
import {
  EJERCICIO_REPOSITORY,
  IEjercicioRepository,
} from '../../ejercicios/domain/ejercicio.repository';
import {
  ISesionRepository,
  SESION_REPOSITORY,
} from '../../sesiones/domain/sesion.repository';
import {
  IVinculoRepository,
  VINCULO_REPOSITORY,
} from '../../vinculos/domain/vinculo.repository';

@Injectable()
export class ListarEjerciciosEvolucionUseCase {
  constructor(
    @Inject(SESION_REPOSITORY)
    private readonly sesionRepo: ISesionRepository,
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
    @Inject(VINCULO_REPOSITORY)
    private readonly vinculoRepo: IVinculoRepository,
  ) {}

  async execute(actor: AuthenticatedUser, alumnoIdParam?: string) {
    const targetAlumnoId = alumnoIdParam || actor.id;

    if (targetAlumnoId === actor.id) {
      if (!actor.roles.includes('ALUMNO')) {
        throw new DomainForbiddenError(
          'No posee el rol de alumno para consultar su evolución.',
        );
      }
    } else {
      if (!actor.roles.includes('ENTRENADOR')) {
        throw new DomainForbiddenError(
          'Solo un entrenador puede consultar la evolución de sus alumnos (RN-29).',
        );
      }
      const vinculado = await this.vinculoRepo.hasActiveLink(
        actor.id,
        targetAlumnoId,
      );
      if (!vinculado) {
        throw new DomainForbiddenError(
          'Solo puede consultar la evolución de alumnos con vínculo activo (RN-29).',
        );
      }
    }

    const finalizadas =
      await this.sesionRepo.findFinishedByAlumno(targetAlumnoId);
    const ejercicioIds = Array.from(
      new Set(finalizadas.flatMap((s) => s.series.map((x) => x.ejercicioId))),
    );

    if (ejercicioIds.length === 0) {
      return [];
    }

    const ejercicios = await this.ejercicioRepo.findByIds(ejercicioIds);
    return ejercicios
      .sort((a, b) => a.nombre.localeCompare(b.nombre))
      .map((e) => ({
        id: e.id,
        nombre: e.nombre,
        grupoMuscular: e.grupoMuscular,
        tipoRegistro: e.tipoRegistro,
        estado: e.estado,
      }));
  }
}
