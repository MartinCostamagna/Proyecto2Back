import { Asignacion, EstadoAsignacion } from '../domain/asignacion.entity';
import { AsignacionOrmEntity } from './asignacion.orm-entity';

function toDateStr(value: string | Date): string {
  if (typeof value === 'string') {
    return value.slice(0, 10);
  }
  return new Date(value).toISOString().slice(0, 10);
}

export class AsignacionMapper {
  static toDomain(orm: AsignacionOrmEntity): Asignacion {
    return Asignacion.reconstituir({
      id: orm.id,
      alumnoId: orm.alumnoId,
      rutinaId: orm.rutinaId,
      asignadorId: orm.asignadorId,
      fechaInicio: toDateStr(orm.fechaInicio),
      fechaFin: orm.fechaFin ? toDateStr(orm.fechaFin) : null,
      estado: orm.estado as EstadoAsignacion,
      creadoEn: orm.creadoEn,
    });
  }

  static toOrm(domain: Asignacion): AsignacionOrmEntity {
    const orm = new AsignacionOrmEntity();
    orm.id = domain.id;
    orm.alumnoId = domain.alumnoId;
    orm.rutinaId = domain.rutinaId;
    orm.asignadorId = domain.asignadorId;
    orm.fechaInicio = domain.fechaInicio;
    orm.fechaFin = domain.fechaFin;
    orm.estado = domain.estado;
    orm.creadoEn = domain.creadoEn;
    return orm;
  }
}
