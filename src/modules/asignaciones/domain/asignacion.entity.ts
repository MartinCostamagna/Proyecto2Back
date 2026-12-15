import { randomUUID } from 'node:crypto';
import { DomainRuleViolationError } from '../../../common/domain/domain-error';

export type EstadoAsignacion = 'ACTIVA' | 'FINALIZADA';

export interface AsignacionProps {
  id: string;
  alumnoId: string;
  rutinaId: string;
  asignadorId: string;
  fechaInicio: string; // YYYY-MM-DD
  fechaFin: string | null;
  estado: EstadoAsignacion;
  creadoEn: Date;
}

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Aggregate root representing a temporal routine assignment to a student (RN-11..RN-15).
 */
export class Asignacion {
  private constructor(private readonly props: AsignacionProps) {}

  static crear(params: {
    id?: string;
    alumnoId: string;
    rutinaId: string;
    asignadorId: string;
    fechaInicio: string;
    fechaFin?: string | null;
    creadoEn?: Date;
  }): Asignacion {
    const fechaInicio = params.fechaInicio?.trim() ?? '';
    const fechaFin = params.fechaFin?.trim() || null;

    if (!fechaInicio || !ISO_DATE_REGEX.test(fechaInicio)) {
      throw new DomainRuleViolationError(
        'La asignación debe tener una fecha de inicio válida (YYYY-MM-DD) (RN-14).',
      );
    }

    if (fechaFin) {
      if (!ISO_DATE_REGEX.test(fechaFin)) {
        throw new DomainRuleViolationError(
          'La fecha de fin debe tener formato YYYY-MM-DD (RN-14).',
        );
      }
      if (fechaFin < fechaInicio) {
        throw new DomainRuleViolationError(
          'La fecha de fin no puede ser anterior a la fecha de inicio (RN-14).',
        );
      }
    }

    return new Asignacion({
      id: params.id ?? randomUUID(),
      alumnoId: params.alumnoId,
      rutinaId: params.rutinaId,
      asignadorId: params.asignadorId,
      fechaInicio,
      fechaFin,
      estado: 'ACTIVA',
      creadoEn: params.creadoEn ?? new Date(),
    });
  }

  static reconstituir(props: AsignacionProps): Asignacion {
    return new Asignacion({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get alumnoId(): string {
    return this.props.alumnoId;
  }

  get rutinaId(): string {
    return this.props.rutinaId;
  }

  get asignadorId(): string {
    return this.props.asignadorId;
  }

  get fechaInicio(): string {
    return this.props.fechaInicio;
  }

  get fechaFin(): string | null {
    return this.props.fechaFin;
  }

  get estado(): EstadoAsignacion {
    return this.props.estado;
  }

  get creadoEn(): Date {
    return this.props.creadoEn;
  }

  estaActiva(): boolean {
    return this.props.estado === 'ACTIVA';
  }

  finalizar(fechaFin?: string): void {
    if (this.props.estado === 'FINALIZADA') {
      return;
    }
    const today = fechaFin ?? new Date().toISOString().slice(0, 10);
    this.props.estado = 'FINALIZADA';
    this.props.fechaFin =
      today < this.props.fechaInicio ? this.props.fechaInicio : today;
  }
}
