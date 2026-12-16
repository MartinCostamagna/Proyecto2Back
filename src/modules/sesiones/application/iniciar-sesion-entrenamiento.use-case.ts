import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  DomainConflictError,
  DomainForbiddenError,
  DomainNotFoundError,
  DomainRuleViolationError,
} from '../../../common/domain/domain-error';
import {
  ASIGNACION_REPOSITORY,
  IAsignacionRepository,
} from '../../asignaciones/domain/asignacion.repository';
import {
  IRutinaRepository,
  RUTINA_REPOSITORY,
} from '../../rutinas/domain/rutina.repository';
import { SesionEntrenamiento } from '../domain/sesion.entity';
import {
  ISesionRepository,
  SESION_REPOSITORY,
} from '../domain/sesion.repository';

@Injectable()
export class IniciarSesionEntrenamientoUseCase {
  constructor(
    @Inject(SESION_REPOSITORY)
    private readonly sesionRepo: ISesionRepository,
    @Inject(ASIGNACION_REPOSITORY)
    private readonly asignacionRepo: IAsignacionRepository,
    @Inject(RUTINA_REPOSITORY)
    private readonly rutinaRepo: IRutinaRepository,
  ) {}

  async execute(actor: AuthenticatedUser, diaRutinaId: string) {
    if (!actor.roles.includes('ALUMNO')) {
      throw new DomainForbiddenError(
        'Solo un usuario con rol de alumno puede iniciar sesiones de entrenamiento.',
      );
    }

    const sesionEnCurso = await this.sesionRepo.findInProgressByAlumno(
      actor.id,
    );
    if (sesionEnCurso) {
      throw new DomainConflictError(
        'Ya tiene una sesión de entrenamiento en curso (RN-19).',
      );
    }

    const asignacion = await this.asignacionRepo.findActiveByAlumno(actor.id);
    if (!asignacion) {
      throw new DomainRuleViolationError(
        'No tiene una asignación de rutina vigente para iniciar una sesión (RN-18).',
      );
    }

    const rutina = await this.rutinaRepo.findById(asignacion.rutinaId);
    if (!rutina) {
      throw new DomainNotFoundError('La rutina asignada no existe.');
    }

    const vigente = rutina.obtenerVersionVigente();
    const dia = vigente.dias.find((d) => d.id === diaRutinaId);
    if (!dia) {
      throw new DomainRuleViolationError(
        'El día seleccionado no pertenece a la versión vigente de la rutina asignada (RN-18).',
      );
    }

    const sesion = SesionEntrenamiento.iniciar({
      alumnoId: actor.id,
      asignacionId: asignacion.id,
      rutinaId: rutina.id,
      versionRutinaId: vigente.id,
      numeroVersion: vigente.numeroVersion,
      dia,
    });

    const saved = await this.sesionRepo.save(sesion);
    return {
      id: saved.id,
      alumnoId: saved.alumnoId,
      asignacionId: saved.asignacionId,
      rutinaId: saved.rutinaId,
      rutinaNombre: rutina.nombre,
      numeroVersion: saved.numeroVersion,
      diaNombre: saved.diaNombre,
      fechaInicio: saved.fechaInicio,
      estado: saved.estado,
      planificados: saved.planificados,
      series: saved.series,
    };
  }
}
