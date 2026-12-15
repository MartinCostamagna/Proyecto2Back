import { EstadoSesion, SesionEntrenamiento } from '../domain/sesion.entity';
import { SesionOrmEntity } from './sesion.orm-entities';

export class SesionMapper {
  static toDomain(orm: SesionOrmEntity): SesionEntrenamiento {
    return SesionEntrenamiento.reconstituir({
      id: orm.id,
      alumnoId: orm.alumnoId,
      asignacionId: orm.asignacionId,
      rutinaId: orm.rutinaId,
      versionRutinaId: orm.versionRutinaId,
      numeroVersion: orm.numeroVersion,
      diaRutinaId: orm.diaRutinaId,
      diaNombre: orm.diaNombre,
      fechaInicio: orm.fechaInicio,
      fechaFin: orm.fechaFin,
      estado: orm.estado as EstadoSesion,
      planificados: (orm.planificados ?? []).map((p) => ({
        id: p.id,
        ejercicioId: p.ejercicioId,
        orden: p.orden,
        seriesObjetivo: p.seriesObjetivo,
        repeticionesObjetivo: p.repeticionesObjetivo,
        rpe: p.rpe !== null ? Number(p.rpe) : null,
        cargaSugerida:
          p.cargaSugerida !== null ? Number(p.cargaSugerida) : null,
      })),
      series: (orm.series ?? []).map((s) => ({
        id: s.id,
        ejercicioId: s.ejercicioId,
        numeroSerie: s.numeroSerie,
        pesoKg: Number(s.pesoKg),
        repeticiones: s.repeticiones,
      })),
    });
  }
}
