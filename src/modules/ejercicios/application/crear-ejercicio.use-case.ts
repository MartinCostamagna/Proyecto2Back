import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  DomainConflictError,
  DomainForbiddenError,
} from '../../../common/domain/domain-error';
import { Ejercicio, TipoRegistroEjercicio } from '../domain/ejercicio.entity';
import {
  EJERCICIO_REPOSITORY,
  IEjercicioRepository,
} from '../domain/ejercicio.repository';

export interface CrearEjercicioCommand {
  nombre: string;
  grupoMuscular: string;
  descripcionTecnica?: string | null;
  tipoRegistro: TipoRegistroEjercicio;
}

@Injectable()
export class CrearEjercicioUseCase {
  constructor(
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
  ) {}

  async execute(
    actor: AuthenticatedUser,
    cmd: CrearEjercicioCommand,
  ): Promise<Ejercicio> {
    if (!actor.roles.includes('ENTRENADOR')) {
      throw new DomainForbiddenError(
        'Solo un usuario con rol de entrenador puede crear ejercicios (RN-45).',
      );
    }

    const nombreTrimmed = cmd.nombre?.trim() ?? '';
    if (nombreTrimmed) {
      const existing =
        await this.ejercicioRepo.findByNombreIgnoreCase(nombreTrimmed);
      if (existing) {
        throw new DomainConflictError(
          'Ya existe un ejercicio con ese nombre en el catálogo global (RN-01).',
        );
      }
    }

    const ejercicio = Ejercicio.crear({
      nombre: cmd.nombre,
      grupoMuscular: cmd.grupoMuscular,
      descripcionTecnica: cmd.descripcionTecnica,
      tipoRegistro: cmd.tipoRegistro,
      creadorId: actor.id,
    });

    return this.ejercicioRepo.save(ejercicio);
  }
}
