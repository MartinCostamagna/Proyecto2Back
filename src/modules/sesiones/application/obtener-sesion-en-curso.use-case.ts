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
} from '../../rutinas/domain/rutina.repository';
import {
  ISesionRepository,
  SESION_REPOSITORY,
} from '../domain/sesion.repository';

@Injectable()
export class ObtenerSesionEnCursoUseCase {
  constructor(
    @Inject(SESION_REPOSITORY)
    private readonly sesionRepo: ISesionRepository,
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
    @Inject(RUTINA_REPOSITORY)
    private readonly rutinaRepo: IRutinaRepository,
  ) {}

  async execute(actor: AuthenticatedUser) {
    if (!actor.roles.includes('ALUMNO')) {
      throw new DomainForbiddenError(
        'Solo un usuario con rol de alumno puede consultar su sesión en curso.',
      );
    }

    const sesion = await this.sesionRepo.findInProgressByAlumno(actor.id);
    if (!sesion) {
      return { sesion: null };
    }

    const exerciseIds = Array.from(
      new Set([
        ...sesion.planificados.map((p) => p.ejercicioId),
        ...sesion.series.map((s) => s.ejercicioId),
      ]),
    );
    const [ejercicios, rutina] = await Promise.all([
      this.ejercicioRepo.findByIds(exerciseIds),
      this.rutinaRepo.findById(sesion.rutinaId),
    ]);
    const ejMap = new Map(ejercicios.map((e) => [e.id, e]));

    return {
      sesion: {
        id: sesion.id,
        alumnoId: sesion.alumnoId,
        asignacionId: sesion.asignacionId,
        rutinaId: sesion.rutinaId,
        rutinaNombre: rutina?.nombre ?? 'Rutina',
        numeroVersion: sesion.numeroVersion,
        diaNombre: sesion.diaNombre,
        fechaInicio: sesion.fechaInicio,
        fechaFin: sesion.fechaFin,
        estado: sesion.estado,
        planificados: sesion.planificados.map((p) => ({
          ...p,
          ejercicioNombre: ejMap.get(p.ejercicioId)?.nombre ?? 'Ejercicio',
          ejercicioTipoRegistro:
            ejMap.get(p.ejercicioId)?.tipoRegistro ?? 'PESO_REPS',
        })),
        series: sesion.series.map((s) => ({
          ...s,
          ejercicioNombre: ejMap.get(s.ejercicioId)?.nombre ?? 'Ejercicio',
          ejercicioTipoRegistro:
            ejMap.get(s.ejercicioId)?.tipoRegistro ?? 'PESO_REPS',
        })),
      },
    };
  }
}
