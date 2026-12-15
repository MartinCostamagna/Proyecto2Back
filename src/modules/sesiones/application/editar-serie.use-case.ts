import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { DomainNotFoundError } from '../../../common/domain/domain-error';
import {
  EJERCICIO_REPOSITORY,
  IEjercicioRepository,
} from '../../ejercicios/domain/ejercicio.repository';
import {
  ISesionRepository,
  SESION_REPOSITORY,
} from '../domain/sesion.repository';

@Injectable()
export class EditarSerieUseCase {
  constructor(
    @Inject(SESION_REPOSITORY)
    private readonly sesionRepo: ISesionRepository,
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
  ) {}

  async execute(
    actor: AuthenticatedUser,
    sesionId: string,
    serieId: string,
    cmd: { pesoKg?: number; repeticiones: number },
  ) {
    const sesion = await this.sesionRepo.findById(sesionId);
    if (!sesion) {
      throw new DomainNotFoundError('Sesión de entrenamiento no encontrada.');
    }

    const existingSerie = sesion.series.find((s) => s.id === serieId);
    if (!existingSerie) {
      throw new DomainNotFoundError('Serie no encontrada en la sesión.');
    }

    const ejercicio = await this.ejercicioRepo.findById(
      existingSerie.ejercicioId,
    );
    if (!ejercicio) {
      throw new DomainNotFoundError('Ejercicio no encontrado.');
    }

    const updated = sesion.editarSerie(actor.id, serieId, ejercicio, cmd);
    await this.sesionRepo.save(sesion);
    return updated;
  }
}
