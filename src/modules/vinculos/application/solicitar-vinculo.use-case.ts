import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  DomainConflictError,
  DomainForbiddenError,
  DomainNotFoundError,
  DomainRuleViolationError,
} from '../../../common/domain/domain-error';
import {
  IUsuarioRepository,
  USUARIO_REPOSITORY,
} from '../../usuarios/domain/usuario.repository';
import { Vinculo } from '../domain/vinculo.entity';
import {
  IVinculoRepository,
  VINCULO_REPOSITORY,
} from '../domain/vinculo.repository';

@Injectable()
export class SolicitarVinculoUseCase {
  constructor(
    @Inject(VINCULO_REPOSITORY)
    private readonly vinculoRepo: IVinculoRepository,
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: IUsuarioRepository,
  ) {}

  async execute(actor: AuthenticatedUser, alumnoEmail: string) {
    if (!actor.roles.includes('ENTRENADOR')) {
      throw new DomainForbiddenError(
        'Solo un usuario con rol de entrenador puede solicitar vínculos.',
      );
    }

    const alumno = await this.usuarioRepo.findByEmail(alumnoEmail);
    if (!alumno) {
      throw new DomainNotFoundError(
        'No existe ningún usuario registrado con ese correo electrónico.',
      );
    }

    if (alumno.id === actor.id) {
      throw new DomainRuleViolationError(
        'No se requiere vínculo en modo autogestión (RN-34).',
      );
    }

    if (!alumno.tieneRol('ALUMNO')) {
      throw new DomainRuleViolationError(
        'El usuario indicado no posee el rol de alumno.',
      );
    }

    const existente = await this.vinculoRepo.findPendingOrActive(
      actor.id,
      alumno.id,
    );
    if (existente) {
      throw new DomainConflictError(
        'Ya existe un vínculo pendiente o activo con ese alumno (RN-31).',
      );
    }

    const vinculo = Vinculo.solicitar({
      entrenadorId: actor.id,
      alumnoId: alumno.id,
    });

    const saved = await this.vinculoRepo.save(vinculo);
    return {
      id: saved.id,
      entrenadorId: saved.entrenadorId,
      alumnoId: saved.alumnoId,
      alumnoNombre: alumno.nombreCompleto,
      alumnoEmail: alumno.email,
      estado: saved.estado,
      fechaInicio: saved.fechaInicio,
      fechaFin: saved.fechaFin,
    };
  }
}
