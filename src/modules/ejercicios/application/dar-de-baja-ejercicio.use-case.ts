import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  DomainForbiddenError,
  DomainNotFoundError,
} from '../../../common/domain/domain-error';
import { Ejercicio } from '../domain/ejercicio.entity';
import {
  EJERCICIO_REPOSITORY,
  IEjercicioRepository,
} from '../domain/ejercicio.repository';

@Injectable()
export class DarDeBajaEjercicioUseCase {
  constructor(
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
  ) {}

  async execute(
    actor: AuthenticatedUser,
    ejercicioId: string,
  ): Promise<Ejercicio> {
    if (!actor.roles.includes('ENTRENADOR')) {
      throw new DomainForbiddenError(
        'Solo un usuario con rol de entrenador puede dar de baja ejercicios (RN-05).',
      );
    }

    const ejercicio = await this.ejercicioRepo.findById(ejercicioId);
    if (!ejercicio) {
      throw new DomainNotFoundError('Ejercicio no encontrado.');
    }

    ejercicio.darDeBaja();
    return this.ejercicioRepo.save(ejercicio);
  }
}
