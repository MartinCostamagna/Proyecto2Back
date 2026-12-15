import { RolUsuario } from '../../../common/domain/authenticated-user';
import { Usuario } from '../domain/usuario.entity';
import { UsuarioOrmEntity } from './usuario.orm-entity';

export class UsuarioMapper {
  static toDomain(orm: UsuarioOrmEntity): Usuario {
    return Usuario.reconstituir({
      id: orm.id,
      nombre: orm.nombre,
      apellido: orm.apellido,
      fechaNacimiento:
        typeof orm.fechaNacimiento === 'string'
          ? orm.fechaNacimiento.slice(0, 10)
          : new Date(orm.fechaNacimiento).toISOString().slice(0, 10),
      email: orm.email,
      passwordHash: orm.passwordHash,
      roles: orm.roles as RolUsuario[],
      creadoEn: orm.creadoEn,
    });
  }

  static toOrm(domain: Usuario): UsuarioOrmEntity {
    const orm = new UsuarioOrmEntity();
    orm.id = domain.id;
    orm.nombre = domain.nombre;
    orm.apellido = domain.apellido;
    orm.fechaNacimiento = domain.fechaNacimiento;
    orm.email = domain.email;
    orm.passwordHash = domain.passwordHash;
    orm.roles = domain.roles;
    orm.creadoEn = domain.creadoEn;
    return orm;
  }
}
