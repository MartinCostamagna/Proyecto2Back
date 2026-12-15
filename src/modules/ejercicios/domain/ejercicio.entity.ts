import { randomUUID } from 'node:crypto';
import {
  DomainConflictError,
  DomainRuleViolationError,
} from '../../../common/domain/domain-error';

export type TipoRegistroEjercicio = 'PESO_REPS' | 'TIEMPO';
export type EstadoEjercicio = 'ACTIVO' | 'DADO_DE_BAJA';

export const TIPOS_REGISTRO: readonly TipoRegistroEjercicio[] = [
  'PESO_REPS',
  'TIEMPO',
];

export interface EjercicioProps {
  id: string;
  nombre: string;
  grupoMuscular: string;
  descripcionTecnica: string | null;
  tipoRegistro: TipoRegistroEjercicio;
  creadorId: string;
  estado: EstadoEjercicio;
  creadoEn: Date;
}

/**
 * Aggregate root for the global Exercise Catalog (RN-01..RN-04, RN-45, RN-46).
 */
export class Ejercicio {
  private constructor(private readonly props: EjercicioProps) {}

  static crear(params: {
    id?: string;
    nombre: string;
    grupoMuscular: string;
    descripcionTecnica?: string | null;
    tipoRegistro: TipoRegistroEjercicio;
    creadorId: string;
    creadoEn?: Date;
  }): Ejercicio {
    const nombre = params.nombre?.trim() ?? '';
    const grupoMuscular = params.grupoMuscular?.trim() ?? '';
    const descripcionTecnica = params.descripcionTecnica?.trim() || null;

    if (!nombre) {
      throw new DomainRuleViolationError(
        'El nombre del ejercicio es obligatorio (RN-01).',
      );
    }
    if (!grupoMuscular) {
      throw new DomainRuleViolationError(
        'Todo ejercicio debe tener un grupo muscular principal (RN-02).',
      );
    }
    if (!TIPOS_REGISTRO.includes(params.tipoRegistro)) {
      throw new DomainRuleViolationError(
        'El tipo de registro debe ser PESO_REPS o TIEMPO (RN-03).',
      );
    }

    return new Ejercicio({
      id: params.id ?? randomUUID(),
      nombre,
      grupoMuscular,
      descripcionTecnica,
      tipoRegistro: params.tipoRegistro,
      creadorId: params.creadorId,
      estado: 'ACTIVO',
      creadoEn: params.creadoEn ?? new Date(),
    });
  }

  static reconstituir(props: EjercicioProps): Ejercicio {
    return new Ejercicio({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get nombre(): string {
    return this.props.nombre;
  }

  get grupoMuscular(): string {
    return this.props.grupoMuscular;
  }

  get descripcionTecnica(): string | null {
    return this.props.descripcionTecnica;
  }

  get tipoRegistro(): TipoRegistroEjercicio {
    return this.props.tipoRegistro;
  }

  get creadorId(): string {
    return this.props.creadorId;
  }

  get estado(): EstadoEjercicio {
    return this.props.estado;
  }

  get creadoEn(): Date {
    return this.props.creadoEn;
  }

  estaActivo(): boolean {
    return this.props.estado === 'ACTIVO';
  }

  /**
   * Edits exercise details.
   * Enforces RN-46: tipoRegistro cannot be modified once the exercise is referenced
   * by routine details or recorded sets.
   */
  editar(
    cambios: {
      nombre?: string;
      grupoMuscular?: string;
      descripcionTecnica?: string | null;
      tipoRegistro?: TipoRegistroEjercicio;
    },
    enUso: boolean,
  ): void {
    if (cambios.nombre !== undefined) {
      const nombre = cambios.nombre.trim();
      if (!nombre) {
        throw new DomainRuleViolationError(
          'El nombre del ejercicio es obligatorio (RN-01).',
        );
      }
      this.props.nombre = nombre;
    }

    if (cambios.grupoMuscular !== undefined) {
      const grupo = cambios.grupoMuscular.trim();
      if (!grupo) {
        throw new DomainRuleViolationError(
          'Todo ejercicio debe tener un grupo muscular principal (RN-02).',
        );
      }
      this.props.grupoMuscular = grupo;
    }

    if (cambios.descripcionTecnica !== undefined) {
      this.props.descripcionTecnica =
        cambios.descripcionTecnica?.trim() || null;
    }

    if (
      cambios.tipoRegistro !== undefined &&
      cambios.tipoRegistro !== this.props.tipoRegistro
    ) {
      if (!TIPOS_REGISTRO.includes(cambios.tipoRegistro)) {
        throw new DomainRuleViolationError(
          'El tipo de registro debe ser PESO_REPS o TIEMPO (RN-03).',
        );
      }
      if (enUso) {
        throw new DomainConflictError(
          'No se puede modificar el tipo de registro porque el ejercicio ya tiene series registradas o detalles de rutina asociados (RN-46).',
        );
      }
      this.props.tipoRegistro = cambios.tipoRegistro;
    }
  }

  /** Logical soft-delete preserving history integrity (RN-04, US-05). */
  darDeBaja(): void {
    if (this.props.estado === 'DADO_DE_BAJA') {
      return;
    }
    this.props.estado = 'DADO_DE_BAJA';
  }
}
