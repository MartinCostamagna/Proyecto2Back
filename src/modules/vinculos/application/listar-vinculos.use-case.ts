import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  ASIGNACION_REPOSITORY,
  IAsignacionRepository,
} from '../../asignaciones/domain/asignacion.repository';
import {
  IRutinaRepository,
  RUTINA_REPOSITORY,
} from '../../rutinas/domain/rutina.repository';
import {
  IUsuarioRepository,
  USUARIO_REPOSITORY,
} from '../../usuarios/domain/usuario.repository';
import {
  IVinculoRepository,
  VINCULO_REPOSITORY,
} from '../domain/vinculo.repository';

@Injectable()
export class ListarVinculosUseCase {
  constructor(
    @Inject(VINCULO_REPOSITORY)
    private readonly vinculoRepo: IVinculoRepository,
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: IUsuarioRepository,
    @Inject(ASIGNACION_REPOSITORY)
    private readonly asignacionRepo: IAsignacionRepository,
    @Inject(RUTINA_REPOSITORY)
    private readonly rutinaRepo: IRutinaRepository,
  ) {}

  async execute(actor: AuthenticatedUser) {
    const [comoEntrenador, comoAlumno] = await Promise.all([
      actor.roles.includes('ENTRENADOR')
        ? this.vinculoRepo.findByEntrenador(actor.id)
        : Promise.resolve([]),
      actor.roles.includes('ALUMNO')
        ? this.vinculoRepo.findByAlumno(actor.id)
        : Promise.resolve([]),
    ]);

    const userIds = Array.from(
      new Set([
        ...comoEntrenador.map((v) => v.alumnoId),
        ...comoAlumno.map((v) => v.entrenadorId),
      ]),
    );
    const users = await this.usuarioRepo.findByIds(userIds);
    const userMap = new Map(users.map((u) => [u.id, u]));

    const alumnos = await Promise.all(
      comoEntrenador.map(async (v) => {
        const alumno = userMap.get(v.alumnoId);
        let rutinaActivaNombre: string | null = null;
        if (v.estado === 'ACTIVO') {
          const activeAsig = await this.asignacionRepo.findActiveByAlumno(
            v.alumnoId,
          );
          if (activeAsig && activeAsig.asignadorId === actor.id) {
            const r = await this.rutinaRepo.findById(activeAsig.rutinaId);
            rutinaActivaNombre = r?.nombre ?? null;
          }
        }
        return {
          id: v.id,
          entrenadorId: v.entrenadorId,
          alumnoId: v.alumnoId,
          alumnoNombre: alumno?.nombreCompleto ?? 'Alumno',
          alumnoEmail: alumno?.email ?? '',
          estado: v.estado,
          fechaInicio: v.fechaInicio,
          fechaFin: v.fechaFin,
          rutinaActivaNombre,
        };
      }),
    );

    const entrenadores = comoAlumno.map((v) => {
      const ent = userMap.get(v.entrenadorId);
      return {
        id: v.id,
        entrenadorId: v.entrenadorId,
        alumnoId: v.alumnoId,
        entrenadorNombre: ent?.nombreCompleto ?? 'Entrenador',
        entrenadorEmail: ent?.email ?? '',
        estado: v.estado,
        fechaInicio: v.fechaInicio,
        fechaFin: v.fechaFin,
      };
    });

    return {
      comoEntrenador: alumnos,
      comoAlumno: entrenadores,
    };
  }
}
