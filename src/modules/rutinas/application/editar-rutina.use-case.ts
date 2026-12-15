import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  DomainForbiddenError,
  DomainNotFoundError,
  DomainRuleViolationError,
} from '../../../common/domain/domain-error';
import {
  EJERCICIO_REPOSITORY,
  IEjercicioRepository,
} from '../../ejercicios/domain/ejercicio.repository';
import { DiaRutinaInput } from '../domain/rutina.entity';
import {
  IRutinaRepository,
  RUTINA_REPOSITORY,
} from '../domain/rutina.repository';

export interface EditarRutinaCommand {
  nombre: string;
  dias: DiaRutinaInput[];
}

@Injectable()
export class EditarRutinaUseCase {
  constructor(
    @Inject(RUTINA_REPOSITORY)
    private readonly rutinaRepo: IRutinaRepository,
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
  ) {}

  async execute(
    actor: AuthenticatedUser,
    rutinaId: string,
    cmd: EditarRutinaCommand,
  ) {
    if (!actor.roles.includes('ENTRENADOR')) {
      throw new DomainForbiddenError(
        'Solo un usuario con rol de entrenador puede editar rutinas.',
      );
    }

    const rutina = await this.rutinaRepo.findById(rutinaId);
    if (!rutina) {
      throw new DomainNotFoundError('Rutina no encontrada.');
    }

    const exerciseIds = Array.from(
      new Set(
        (cmd.dias ?? []).flatMap((d) =>
          (d.detalles ?? []).map((det) => det.ejercicioId).filter(Boolean),
        ),
      ),
    );

    if (exerciseIds.length > 0) {
      const ejercicios = await this.ejercicioRepo.findByIds(exerciseIds);
      const map = new Map(ejercicios.map((e) => [e.id, e]));
      for (const id of exerciseIds) {
        const ej = map.get(id);
        if (!ej) {
          throw new DomainNotFoundError(`El ejercicio ${id} no existe.`);
        }
        if (!ej.estaActivo()) {
          throw new DomainRuleViolationError(
            `El ejercicio "${ej.nombre}" está dado de baja. Reemplácelo por un ejercicio activo (RN-04).`,
          );
        }
      }
    }

    const yaFueAsignada = await this.rutinaRepo.hasAnyAssignment(rutina.id);
    const { versionCreada, numeroVersionVigente } = rutina.editar({
      actorId: actor.id,
      nombre: cmd.nombre,
      dias: cmd.dias,
      yaFueAsignada,
    });

    const saved = await this.rutinaRepo.save(rutina);
    const vigente = saved.obtenerVersionVigente();
    const activeMap = await this.rutinaRepo.countActiveAssignments([saved.id]);

    return {
      id: saved.id,
      nombre: saved.nombre,
      creadorId: saved.creadorId,
      versionCreada,
      versionVigente: numeroVersionVigente,
      totalVersiones: saved.versiones.length,
      asignacionesActivas: activeMap.get(saved.id) ?? 0,
      yaFueAsignada,
      dias: vigente.dias,
    };
  }
}
