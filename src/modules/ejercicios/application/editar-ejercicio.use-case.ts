import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  DomainConflictError,
  DomainForbiddenError,
  DomainNotFoundError,
} from '../../../common/domain/domain-error';
import { Ejercicio, TipoRegistroEjercicio } from '../domain/ejercicio.entity';
import {
  EJERCICIO_REPOSITORY,
  IEjercicioRepository,
} from '../domain/ejercicio.repository';

export interface EditarEjercicioCommand {
  nombre?: string;
  grupoMuscular?: string;
  descripcionTecnica?: string | null;
  tipoRegistro?: TipoRegistroEjercicio;
}

@Injectable()
export class EditarEjercicioUseCase {
  constructor(
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
  ) {}

  async execute(
    actor: AuthenticatedUser,
    ejercicioId: string,
    cmd: EditarEjercicioCommand,
  ): Promise<Ejercicio> {
    if (!actor.roles.includes('ENTRENADOR')) {
      throw new DomainForbiddenError(
        'Solo un usuario con rol de entrenador puede editar ejercicios (RN-45).',
      );
    }

    const ejercicio = await this.ejercicioRepo.findById(ejercicioId);
    if (!ejercicio) {
      throw new DomainNotFoundError('Ejercicio no encontrado.');
    }

    if (cmd.nombre !== undefined) {
      const nombreTrimmed = cmd.nombre.trim();
      const duplicado =
        await this.ejercicioRepo.findByNombreIgnoreCase(nombreTrimmed);
      if (duplicado && duplicado.id !== ejercicio.id) {
        throw new DomainConflictError(
          'Ya existe otro ejercicio con ese nombre en el catálogo global (RN-01).',
        );
      }
    }

    const enUso = await this.ejercicioRepo.isUsed(ejercicio.id);
    ejercicio.editar(cmd, enUso);

    return this.ejercicioRepo.save(ejercicio);
  }
}
