import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { DomainNotFoundError } from '../../../common/domain/domain-error';
import {
  ISesionRepository,
  SESION_REPOSITORY,
} from '../domain/sesion.repository';

@Injectable()
export class FinalizarSesionUseCase {
  constructor(
    @Inject(SESION_REPOSITORY)
    private readonly sesionRepo: ISesionRepository,
  ) {}

  async execute(actor: AuthenticatedUser, sesionId: string) {
    const sesion = await this.sesionRepo.findById(sesionId);
    if (!sesion) {
      throw new DomainNotFoundError('Sesión de entrenamiento no encontrada.');
    }

    sesion.finalizar(actor.id);
    const saved = await this.sesionRepo.save(sesion);

    return {
      id: saved.id,
      estado: saved.estado,
      fechaInicio: saved.fechaInicio,
      fechaFin: saved.fechaFin,
    };
  }
}
