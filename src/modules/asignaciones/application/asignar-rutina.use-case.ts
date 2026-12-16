import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  DomainForbiddenError,
  DomainNotFoundError,
} from '../../../common/domain/domain-error';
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
import { Asignacion } from '../domain/asignacion.entity';
import {
  ASIGNACION_REPOSITORY,
  IAsignacionRepository,
} from '../domain/asignacion.repository';

export interface AsignarRutinaCommand {
  alumnoId: string;
  rutinaId: string;
  fechaInicio: string;
  fechaFin?: string | null;
}

@Injectable()
export class AsignarRutinaUseCase {
  constructor(
    @Inject(ASIGNACION_REPOSITORY)
    private readonly asignacionRepo: IAsignacionRepository,
    @Inject(RUTINA_REPOSITORY)
    private readonly rutinaRepo: IRutinaRepository,
    @Inject(VINCULO_REPOSITORY)
    private readonly vinculoRepo: IVinculoRepository,
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: IUsuarioRepository,
  ) {}

  async execute(actor: AuthenticatedUser, cmd: AsignarRutinaCommand) {
    if (!actor.roles.includes('ENTRENADOR')) {
      throw new DomainForbiddenError(
        'Solo un usuario con rol de entrenador puede asignar rutinas (RN-14).',
      );
    }

    const rutina = await this.rutinaRepo.findById(cmd.rutinaId);
    if (!rutina) {
      throw new DomainNotFoundError('Rutina no encontrada.');
    }
    if (rutina.creadorId !== actor.id) {
      throw new DomainForbiddenError(
        'Solo puede asignar rutinas propias (RN-14).',
      );
    }

    const esAutogestion = cmd.alumnoId === actor.id;
    if (esAutogestion) {
      if (!actor.roles.includes('ALUMNO')) {
        throw new DomainForbiddenError(
          'Para asignarse una rutina en modo autogestión debe tener ambos roles: entrenador y alumno (RN-15).',
        );
      }
    } else {
      const alumno = await this.usuarioRepo.findById(cmd.alumnoId);
      if (!alumno || !alumno.tieneRol('ALUMNO')) {
        throw new DomainNotFoundError(
          'Alumno no encontrado o sin rol de alumno.',
        );
      }

      const vinculado = await this.vinculoRepo.hasActiveLink(
        actor.id,
        cmd.alumnoId,
      );
      if (!vinculado) {
        throw new DomainForbiddenError(
          'Solo puede asignar rutinas a alumnos con vínculo activo (RN-14).',
        );
      }
    }

    const anterior = await this.asignacionRepo.findActiveByAlumno(cmd.alumnoId);
    const nueva = Asignacion.crear({
      alumnoId: cmd.alumnoId,
      rutinaId: cmd.rutinaId,
      asignadorId: actor.id,
      fechaInicio: cmd.fechaInicio,
      fechaFin: cmd.fechaFin,
    });

    if (anterior) {
      anterior.finalizar(new Date().toISOString().slice(0, 10));
    }

    const saved = await this.asignacionRepo.saveReplacingActive(
      nueva,
      anterior,
    );

    return {
      id: saved.id,
      alumnoId: saved.alumnoId,
      rutinaId: saved.rutinaId,
      asignadorId: saved.asignadorId,
      fechaInicio: saved.fechaInicio,
      fechaFin: saved.fechaFin,
      estado: saved.estado,
      reemplazoAnterior: Boolean(anterior),
    };
  }
}
