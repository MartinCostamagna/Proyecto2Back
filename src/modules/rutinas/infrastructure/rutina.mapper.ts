import { EstadoVersionRutina, Rutina } from '../domain/rutina.entity';
import { RutinaOrmEntity } from './rutina.orm-entities';

export class RutinaMapper {
  static toDomain(orm: RutinaOrmEntity): Rutina {
    return Rutina.reconstituir({
      id: orm.id,
      nombre: orm.nombre,
      creadorId: orm.creadorId,
      creadoEn: orm.creadoEn,
      versiones: (orm.versiones ?? []).map((v) => ({
        id: v.id,
        numeroVersion: v.numeroVersion,
        estado: v.estado as EstadoVersionRutina,
        creadorId: v.creadorId,
        fechaCreacion: v.fechaCreacion,
        dias: (v.dias ?? [])
          .sort((a, b) => a.orden - b.orden)
          .map((d) => ({
            id: d.id,
            nombre: d.nombre,
            orden: d.orden,
            detalles: (d.detalles ?? [])
              .sort((a, b) => a.orden - b.orden)
              .map((det) => ({
                id: det.id,
                ejercicioId: det.ejercicioId,
                orden: det.orden,
                series: det.series,
                repeticionesObjetivo: det.repeticionesObjetivo,
                rpe: det.rpe !== null ? Number(det.rpe) : null,
                cargaSugerida:
                  det.cargaSugerida !== null ? Number(det.cargaSugerida) : null,
              })),
          })),
      })),
    });
  }
}
