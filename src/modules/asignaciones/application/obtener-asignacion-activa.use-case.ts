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
  IUsuarioRepository,
  USUARIO_REPOSITORY,
} from '../../usuarios/domain/usuario.repository';
import {
  ASIGNACION_REPOSITORY,
  IAsignacionRepository,
} from '../domain/asignacion.repository';

@Injectable()
export class ObtenerAsignacionActivaUseCase {
  constructor(
    @Inject(ASIGNACION_REPOSITORY)
    private readonly asignacionRepo: IAsignacionRepository,
    @Inject(RUTINA_REPOSITORY)
    private readonly rutinaRepo: IRutinaRepository,
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: IUsuarioRepository,
  ) {}

  async execute(actor: AuthenticatedUser) {
    if (!actor.roles.includes('ALUMNO')) {
      throw new DomainForbiddenError(
        'Solo un usuario con rol de alumno puede consultar su entrenamiento del día.',
      );
    }

    const asignacion = await this.asignacionRepo.findActiveByAlumno(actor.id);
    if (!asignacion) {
      return { activa: null };
    }

    const rutina = await this.rutinaRepo.findById(asignacion.rutinaId);
    if (!rutina) {
      return { activa: null };
    }

    const vigente = rutina.obtenerVersionVigente();
    const exerciseIds = vigente.dias.flatMap((d) =>
      d.detalles.map((det) => det.ejercicioId),
    );
    const [ejercicios, asignador, ejecuto] = await Promise.all([
      this.ejercicioRepo.findByIds(exerciseIds),
      this.usuarioRepo.findById(asignacion.asignadorId),
      this.rutinaRepo.hasStudentExecutedRoutine(rutina.id, actor.id),
    ]);

    const ejMap = new Map(ejercicios.map((e) => [e.id, e]));

    return {
      activa: {
        asignacion: {
          id: asignacion.id,
          alumnoId: asignacion.alumnoId,
          rutinaId: asignacion.rutinaId,
          asignadorId: asignacion.asignadorId,
          asignadorNombre: asignador?.nombreCompleto ?? 'Entrenador',
          fechaInicio: asignacion.fechaInicio,
          fechaFin: asignacion.fechaFin,
          estado: asignacion.estado,
        },
        rutina: {
          id: rutina.id,
          nombre: rutina.nombre,
          versionVigente: {
            id: vigente.id,
            numeroVersion: vigente.numeroVersion,
            dias: vigente.dias.map((d) => ({
              id: d.id,
              nombre: d.nombre,
              orden: d.orden,
              detalles: d.detalles.map((det) => ({
                id: det.id,
                ejercicioId: det.ejercicioId,
                ejercicioNombre:
                  ejMap.get(det.ejercicioId)?.nombre ?? 'Ejercicio',
                ejercicioTipoRegistro:
                  ejMap.get(det.ejercicioId)?.tipoRegistro ?? 'PESO_REPS',
                orden: det.orden,
                series: det.series,
                repeticionesObjetivo: det.repeticionesObjetivo,
                rpe: det.rpe,
                cargaSugerida: det.cargaSugerida,
              })),
            })),
          },
        },
        puedeVerVersiones: rutina.creadorId === actor.id || ejecuto,
      },
    };
  }
}
