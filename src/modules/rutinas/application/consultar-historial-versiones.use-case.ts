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
  IUsuarioRepository,
  USUARIO_REPOSITORY,
} from '../../usuarios/domain/usuario.repository';
import {
  IRutinaRepository,
  RUTINA_REPOSITORY,
} from '../domain/rutina.repository';

@Injectable()
export class ConsultarHistorialVersionesUseCase {
  constructor(
    @Inject(RUTINA_REPOSITORY)
    private readonly rutinaRepo: IRutinaRepository,
    @Inject(EJERCICIO_REPOSITORY)
    private readonly ejercicioRepo: IEjercicioRepository,
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: IUsuarioRepository,
  ) {}

  async execute(actor: AuthenticatedUser, rutinaId: string) {
    const rutina = await this.rutinaRepo.findById(rutinaId);
    if (!rutina) {
      throw new DomainNotFoundError('Rutina no encontrada.');
    }

    const esCreador = rutina.creadorId === actor.id;
    const alumnoEjecuto = esCreador
      ? true
      : await this.rutinaRepo.hasStudentExecutedRoutine(rutina.id, actor.id);

    if (!esCreador && !alumnoEjecuto) {
      throw new DomainForbiddenError(
        'Solo el creador de la rutina o los alumnos que ejecutaron sesiones sobre alguna de sus versiones pueden consultar el historial (RN-42).',
      );
    }

    const versiones = rutina.versiones.sort(
      (a, b) => b.numeroVersion - a.numeroVersion,
    );

    const [ejercicios, usuarios] = await Promise.all([
      this.ejercicioRepo.findByIds(rutina.obtenerTodosEjercicioIds()),
      this.usuarioRepo.findByIds(versiones.map((v) => v.creadorId)),
    ]);

    const ejMap = new Map(ejercicios.map((e) => [e.id, e]));
    const userMap = new Map(usuarios.map((u) => [u.id, u.nombreCompleto]));

    return {
      rutinaId: rutina.id,
      rutinaNombre: rutina.nombre,
      versiones: versiones.map((v) => ({
        id: v.id,
        numeroVersion: v.numeroVersion,
        estado: v.estado,
        soloLectura: v.estado === 'HISTORICA',
        creadorId: v.creadorId,
        creadorNombre: userMap.get(v.creadorId) ?? 'Usuario',
        fechaCreacion: v.fechaCreacion,
        dias: v.dias.map((d) => ({
          ...d,
          detalles: d.detalles.map((det) => ({
            ...det,
            ejercicioNombre: ejMap.get(det.ejercicioId)?.nombre ?? 'Ejercicio',
            ejercicioTipoRegistro:
              ejMap.get(det.ejercicioId)?.tipoRegistro ?? 'PESO_REPS',
          })),
        })),
      })),
    };
  }
}
