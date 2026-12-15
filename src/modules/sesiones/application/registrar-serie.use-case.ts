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
export class RegistrarSerieUseCase {
  constructor(
    @Inject(SESION_REPOSITORY)
    private readonly sesionRepo: ISesionRepository,
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
  ) {}

  async execute(
    actor: AuthenticatedUser,
    sesionId: string,
    cmd: { ejercicioId: string; pesoKg?: number; repeticiones: number },
  ) {
    const sesion = await this.sesionRepo.findById(sesionId);
    if (!sesion) {
      throw new DomainNotFoundError('Sesión de entrenamiento no encontrada.');
    }

    const ejercicio = await this.ejercicioRepo.findById(cmd.ejercicioId);
    if (!ejercicio) {
      throw new DomainNotFoundError('Ejercicio no encontrado.');
    }

    const serie = sesion.registrarSerie(actor.id, ejercicio, {
      pesoKg: cmd.pesoKg,
      repeticiones: cmd.repeticiones,
    });

    await this.sesionRepo.save(sesion);
    return {
      ...serie,
      ejercicioNombre: ejercicio.nombre,
      ejercicioTipoRegistro: ejercicio.tipoRegistro,
    };
  }
}
