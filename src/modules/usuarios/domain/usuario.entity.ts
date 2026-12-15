import { randomUUID } from 'node:crypto';
import {
  RolUsuario,
  ROLES_USUARIO,
} from '../../../common/domain/authenticated-user';
import { DomainRuleViolationError } from '../../../common/domain/domain-error';

export interface UsuarioProps {
  id: string;
  nombre: string;
  apellido: string;
  fechaNacimiento: string; // YYYY-MM-DD
  email: string;
  passwordHash: string;
  roles: RolUsuario[];
  creadoEn: Date;
}

export interface UsuarioPublico {
  id: string;
  nombre: string;
  apellido: string;
  fechaNacimiento: string;
  email: string;
  roles: RolUsuario[];
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Aggregate root representing a system user.
 * Enforces registration invariants (RN-47..RN-50) and role-based capabilities.
 */
export class Usuario {
  private constructor(private readonly props: UsuarioProps) {}

  static crear(params: {
    id?: string;
    nombre: string;
    apellido: string;
    fechaNacimiento: string;
    email: string;
    passwordHash: string;
    roles: RolUsuario[];
    creadoEn?: Date;
  }): Usuario {
    const nombre = params.nombre?.trim() ?? '';
    const apellido = params.apellido?.trim() ?? '';
    const email = params.email?.trim().toLowerCase() ?? '';
    const fechaNacimiento = params.fechaNacimiento?.trim() ?? '';
    const passwordHash = params.passwordHash ?? '';

    if (!nombre || !apellido || !fechaNacimiento || !email || !passwordHash) {
      throw new DomainRuleViolationError(
        'Todos los datos de registro son obligatorios (RN-47).',
      );
    }

    if (!EMAIL_REGEX.test(email)) {
      throw new DomainRuleViolationError(
        'El correo electrónico no tiene un formato válido (RN-48).',
      );
    }

    if (!ISO_DATE_REGEX.test(fechaNacimiento)) {
      throw new DomainRuleViolationError(
        'La fecha de nacimiento debe tener formato YYYY-MM-DD (RN-49).',
      );
    }

    const parsedDate = new Date(`${fechaNacimiento}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.getTime())) {
      throw new DomainRuleViolationError(
        'La fecha de nacimiento no es una fecha válida (RN-49).',
      );
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    if (fechaNacimiento > todayIso) {
      throw new DomainRuleViolationError(
        'La fecha de nacimiento no puede ser posterior a la fecha actual (RN-49).',
      );
    }

    const uniqueRoles = Array.from(new Set(params.roles ?? []));
    if (
      uniqueRoles.length === 0 ||
      uniqueRoles.some((r) => !ROLES_USUARIO.includes(r))
    ) {
      throw new DomainRuleViolationError(
        'El usuario debe tener al menos un rol válido: ENTRENADOR, ALUMNO o ambos (RN-47).',
      );
    }

    return new Usuario({
      id: params.id ?? randomUUID(),
      nombre,
      apellido,
      fechaNacimiento,
      email,
      passwordHash,
      roles: uniqueRoles,
      creadoEn: params.creadoEn ?? new Date(),
    });
  }

  static reconstituir(props: UsuarioProps): Usuario {
    return new Usuario({ ...props, roles: [...props.roles] });
  }

  get id(): string {
    return this.props.id;
  }

  get nombre(): string {
    return this.props.nombre;
  }

  get apellido(): string {
    return this.props.apellido;
  }

  get nombreCompleto(): string {
    return `${this.props.nombre} ${this.props.apellido}`;
  }

  get fechaNacimiento(): string {
    return this.props.fechaNacimiento;
  }

  get email(): string {
    return this.props.email;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  get roles(): RolUsuario[] {
    return [...this.props.roles];
  }

  get creadoEn(): Date {
    return this.props.creadoEn;
  }

  tieneRol(rol: RolUsuario): boolean {
    return this.props.roles.includes(rol);
  }

  esAutogestion(): boolean {
    return this.tieneRol('ENTRENADOR') && this.tieneRol('ALUMNO');
  }

  /** Returns public user profile omitting passwordHash (RN-50). */
  toPublico(): UsuarioPublico {
    return {
      id: this.props.id,
      nombre: this.props.nombre,
      apellido: this.props.apellido,
      fechaNacimiento: this.props.fechaNacimiento,
      email: this.props.email,
      roles: [...this.props.roles],
    };
  }
}
