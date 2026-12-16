import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { DomainNotFoundError } from '../../../common/domain/domain-error';
import {
  ASIGNACION_REPOSITORY,
  IAsignacionRepository,
} from '../../asignaciones/domain/asignacion.repository';
import {
  IVinculoRepository,
  VINCULO_REPOSITORY,
} from '../domain/vinculo.repository';

@Injectable()
export class FinalizarVinculoUseCase {
  constructor(
    @Inject(VINCULO_REPOSITORY)
    private readonly vinculoRepo: IVinculoRepository,
    @Inject(ASIGNACION_REPOSITORY)
    private readonly asignacionRepo: IAsignacionRepository,
  ) {}

  async execute(actor: AuthenticatedUser, vinculoId: string) {
    const vinculo = await this.vinculoRepo.findById(vinculoId);
    if (!vinculo) {
      throw new DomainNotFoundError('Vínculo no encontrado.');
    }

    vinculo.finalizar(actor.id);
    const saved = await this.vinculoRepo.save(vinculo);

    // RN-33: Al finalizar un vínculo se finalizan las asignaciones que dependían de él.
    await this.asignacionRepo.finalizeActiveByAlumnoAndAsignador(
      saved.alumnoId,
      saved.entrenadorId,
      saved.fechaFin ?? new Date().toISOString().slice(0, 10),
    );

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
