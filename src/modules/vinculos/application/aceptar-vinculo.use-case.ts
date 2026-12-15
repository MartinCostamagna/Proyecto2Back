import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  DomainForbiddenError,
  DomainNotFoundError,
} from '../../../common/domain/domain-error';
import {
  IVinculoRepository,
  VINCULO_REPOSITORY,
} from '../domain/vinculo.repository';

@Injectable()
export class AceptarVinculoUseCase {
  constructor(
    @Inject(VINCULO_REPOSITORY)
    private readonly vinculoRepo: IVinculoRepository,
  ) {}

  async execute(actor: AuthenticatedUser, vinculoId: string) {
    if (!actor.roles.includes('ALUMNO')) {
      throw new DomainForbiddenError(
        'Solo un alumno puede aceptar solicitudes de vínculo.',
      );
    }

    const vinculo = await this.vinculoRepo.findById(vinculoId);
    if (!vinculo) {
      throw new DomainNotFoundError('Vínculo no encontrado.');
    }

    vinculo.aceptar(actor.id);
    const saved = await this.vinculoRepo.save(vinculo);
    return {
      id: saved.id,
      entrenadorId: saved.entrenadorId,
      alumnoId: saved.alumnoId,
      estado: saved.estado,
      fechaInicio: saved.fechaInicio,
      fechaFin: saved.fechaFin,
    };
  }
}
