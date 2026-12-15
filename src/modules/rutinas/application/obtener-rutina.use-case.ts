import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  DomainForbiddenError,
  DomainNotFoundError,
} from '../../../common/domain/domain-error';
import {
  EJERCICIO_REPOSITORY,
  IEjercicioRepository,
} from '../../ejercicios/domain/ejercicio.repository';
import {
  IRutinaRepository,
  RUTINA_REPOSITORY,
} from '../domain/rutina.repository';

@Injectable()
export class ObtenerRutinaUseCase {
  constructor(
    @Inject(RUTINA_REPOSITORY)
    private readonly rutinaRepo: IRutinaRepository,
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
  ) {}

  async execute(actor: AuthenticatedUser, rutinaId: string) {
    const rutina = await this.rutinaRepo.findById(rutinaId);
    if (!rutina) {
      throw new DomainNotFoundError('Rutina no encontrada.');
    }

    if (rutina.creadorId !== actor.id) {
      throw new DomainForbiddenError(
        'No tiene permisos para acceder al detalle de esta rutina.',
      );
    }

    const vigente = rutina.obtenerVersionVigente();
    const [yaFueAsignada, activeCounts, ejercicios] = await Promise.all([
      this.rutinaRepo.hasAnyAssignment(rutina.id),
      this.rutinaRepo.countActiveAssignments([rutina.id]),
      this.ejercicioRepo.findByIds(rutina.obtenerTodosEjercicioIds()),
    ]);

    const ejMap = new Map(ejercicios.map((e) => [e.id, e]));

    return {
      id: rutina.id,
      nombre: rutina.nombre,
      creadorId: rutina.creadorId,
      versionVigente: vigente.numeroVersion,
      totalVersiones: rutina.versiones.length,
      asignacionesActivas: activeCounts.get(rutina.id) ?? 0,
      yaFueAsignada,
      dias: vigente.dias.map((d) => ({
        ...d,
        detalles: d.detalles.map((det) => ({
          ...det,
          ejercicioNombre: ejMap.get(det.ejercicioId)?.nombre ?? 'Ejercicio',
          ejercicioTipoRegistro:
            ejMap.get(det.ejercicioId)?.tipoRegistro ?? 'PESO_REPS',
          ejercicioActivo: ejMap.get(det.ejercicioId)?.estaActivo() ?? false,
        })),
      })),
    };
  }
}
