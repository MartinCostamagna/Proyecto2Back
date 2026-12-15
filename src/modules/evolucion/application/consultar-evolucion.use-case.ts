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
  ISesionRepository,
  SESION_REPOSITORY,
} from '../../sesiones/domain/sesion.repository';
import {
  IVinculoRepository,
  VINCULO_REPOSITORY,
} from '../../vinculos/domain/vinculo.repository';
import { CalculadorEvolucionService } from '../domain/calculador-evolucion.service';

@Injectable()
export class ConsultarEvolucionUseCase {
  constructor(
    @Inject(SESION_REPOSITORY)
    private readonly sesionRepo: ISesionRepository,
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
    @Inject(VINCULO_REPOSITORY)
    private readonly vinculoRepo: IVinculoRepository,
    private readonly calculador: CalculadorEvolucionService,
  ) {}

  async execute(
    actor: AuthenticatedUser,
    params: { ejercicioId: string; alumnoId?: string },
  ) {
    const targetAlumnoId = params.alumnoId || actor.id;

    if (targetAlumnoId === actor.id) {
      if (!actor.roles.includes('ALUMNO')) {
        throw new DomainForbiddenError(
          'No posee el rol de alumno para consultar su evolución.',
        );
      }
    } else {
      if (!actor.roles.includes('ENTRENADOR')) {
        throw new DomainForbiddenError(
          'Solo un entrenador puede consultar la evolución de sus alumnos (RN-27).',
        );
      }
      const vinculado = await this.vinculoRepo.hasActiveLink(
        actor.id,
        targetAlumnoId,
      );
      if (!vinculado) {
        throw new DomainForbiddenError(
          'Solo puede consultar la evolución de alumnos con vínculo activo (RN-27).',
        );
      }
    }

    const ejercicio = await this.ejercicioRepo.findById(params.ejercicioId);
    if (!ejercicio) {
      throw new DomainNotFoundError('Ejercicio no encontrado.');
    }

    const finalizadas =
      await this.sesionRepo.findFinishedByAlumno(targetAlumnoId);
    return this.calculador.calcular(ejercicio, finalizadas);
  }
}
