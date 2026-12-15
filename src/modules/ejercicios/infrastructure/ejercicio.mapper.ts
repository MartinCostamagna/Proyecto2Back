import {
  Ejercicio,
  EstadoEjercicio,
  TipoRegistroEjercicio,
} from '../domain/ejercicio.entity';
import { EjercicioOrmEntity } from './ejercicio.orm-entity';

export class EjercicioMapper {
  static toDomain(orm: EjercicioOrmEntity): Ejercicio {
    return Ejercicio.reconstituir({
      id: orm.id,
      nombre: orm.nombre,
      grupoMuscular: orm.grupoMuscular,
      descripcionTecnica: orm.descripcionTecnica,
      tipoRegistro: orm.tipoRegistro as TipoRegistroEjercicio,
      creadorId: orm.creadorId,
      estado: orm.estado as EstadoEjercicio,
      creadoEn: orm.creadoEn,
    });
  }

  static toOrm(domain: Ejercicio): EjercicioOrmEntity {
    const orm = new EjercicioOrmEntity();
    orm.id = domain.id;
    orm.nombre = domain.nombre;
    orm.grupoMuscular = domain.grupoMuscular;
    orm.descripcionTecnica = domain.descripcionTecnica;
    orm.tipoRegistro = domain.tipoRegistro;
    orm.creadorId = domain.creadorId;
    orm.estado = domain.estado;
    orm.creadoEn = domain.creadoEn;
    return orm;
  }
}
