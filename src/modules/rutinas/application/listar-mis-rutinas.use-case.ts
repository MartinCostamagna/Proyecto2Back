import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import { DomainForbiddenError } from '../../../common/domain/domain-error';
import {
  EJERCICIO_REPOSITORY,
  IEjercicioRepository,
} from '../../ejercicios/domain/ejercicio.repository';
import {
  IRutinaRepository,
  RUTINA_REPOSITORY,
} from '../domain/rutina.repository';

@Injectable()
export class ListarMisRutinasUseCase {
  constructor(
    @Inject(RUTINA_REPOSITORY)
    private readonly rutinaRepo: IRutinaRepository,
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
  ) {}

  async execute(actor: AuthenticatedUser) {
    if (!actor.roles.includes('ENTRENADOR')) {
      throw new DomainForbiddenError(
        'Solo un usuario con rol de entrenador puede gestionar sus rutinas.',
      );
    }

    const rutinas = await this.rutinaRepo.findByCreador(actor.id);
    const ids = rutinas.map((r) => r.id);
    const [activeCounts, ejercicios] = await Promise.all([
      this.rutinaRepo.countActiveAssignments(ids),
      this.ejercicioRepo.findByIds(
        rutinas.flatMap((r) => r.obtenerTodosEjercicioIds()),
      ),
    ]);

    const ejMap = new Map(ejercicios.map((e) => [e.id, e]));

    return Promise.all(
      rutinas.map(async (r) => {
        const vigente = r.obtenerVersionVigente();
        const yaFueAsignada = await this.rutinaRepo.hasAnyAssignment(r.id);
        return {
          id: r.id,
          nombre: r.nombre,
          creadorId: r.creadorId,
          versionVigente: vigente.numeroVersion,
          totalVersiones: r.versiones.length,
          asignacionesActivas: activeCounts.get(r.id) ?? 0,
          yaFueAsignada,
          dias: vigente.dias.map((d) => ({
            ...d,
            detalles: d.detalles.map((det) => ({
              ...det,
              ejercicioNombre:
                ejMap.get(det.ejercicioId)?.nombre ?? 'Ejercicio',
              ejercicioTipoRegistro:
                ejMap.get(det.ejercicioId)?.tipoRegistro ?? 'PESO_REPS',
            })),
          })),
        };
      }),
    );
  }
}
