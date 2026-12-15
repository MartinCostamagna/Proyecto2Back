import { EstadoVinculo, Vinculo } from '../domain/vinculo.entity';
import { VinculoOrmEntity } from './vinculo.orm-entity';

function toDateStr(value: string | Date): string {
  if (typeof value === 'string') {
    return value.slice(0, 10);
  }
  return new Date(value).toISOString().slice(0, 10);
}

export class VinculoMapper {
  static toDomain(orm: VinculoOrmEntity): Vinculo {
    return Vinculo.reconstituir({
      id: orm.id,
      entrenadorId: orm.entrenadorId,
      alumnoId: orm.alumnoId,
      estado: orm.estado as EstadoVinculo,
      fechaInicio: toDateStr(orm.fechaInicio),
      fechaFin: orm.fechaFin ? toDateStr(orm.fechaFin) : null,
      creadoEn: orm.creadoEn,
    });
  }

  static toOrm(domain: Vinculo): VinculoOrmEntity {
    const orm = new VinculoOrmEntity();
    orm.id = domain.id;
    orm.entrenadorId = domain.entrenadorId;
    orm.alumnoId = domain.alumnoId;
    orm.estado = domain.estado;
    orm.fechaInicio = domain.fechaInicio;
    orm.fechaFin = domain.fechaFin;
    orm.creadoEn = domain.creadoEn;
    return orm;
  }
}
