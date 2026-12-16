import { randomUUID } from 'node:crypto';
import {
  DomainForbiddenError,
  DomainRuleViolationError,
} from '../../../common/domain/domain-error';

export type EstadoVinculo = 'PENDIENTE' | 'ACTIVO' | 'FINALIZADO';

export interface VinculoProps {
  id: string;
  entrenadorId: string;
  alumnoId: string;
  estado: EstadoVinculo;
  fechaInicio: string; // YYYY-MM-DD
  fechaFin: string | null;
  creadoEn: Date;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Aggregate root representing the explicit Entrenador–Alumno relationship (RN-30..RN-34).
 */
export class Vinculo {
  private constructor(private readonly props: VinculoProps) {}

  static solicitar(params: {
    id?: string;
    entrenadorId: string;
    alumnoId: string;
    fechaInicio?: string;
    creadoEn?: Date;
  }): Vinculo {
    if (!params.entrenadorId || !params.alumnoId) {
      throw new DomainRuleViolationError(
        'El entrenador y el alumno son obligatorios.',
      );
    }
    if (params.entrenadorId === params.alumnoId) {
      throw new DomainRuleViolationError(
        'En modo autogestión no se crea vínculo consigo mismo (RN-34).',
      );
    }

    return new Vinculo({
      id: params.id ?? randomUUID(),
      entrenadorId: params.entrenadorId,
      alumnoId: params.alumnoId,
      estado: 'PENDIENTE',
      fechaInicio: params.fechaInicio ?? todayIso(),
      fechaFin: null,
      creadoEn: params.creadoEn ?? new Date(),
    });
  }

  static reconstituir(props: VinculoProps): Vinculo {
    return new Vinculo({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get entrenadorId(): string {
    return this.props.entrenadorId;
  }

  get alumnoId(): string {
    return this.props.alumnoId;
  }

  get estado(): EstadoVinculo {
    return this.props.estado;
  }

  get fechaInicio(): string {
    return this.props.fechaInicio;
  }

  get fechaFin(): string | null {
    return this.props.fechaFin;
  }

  get creadoEn(): Date {
    return this.props.creadoEn;
  }

  estaActivo(): boolean {
    return this.props.estado === 'ACTIVO';
  }

  aceptar(actorId: string, fechaInicio?: string): void {
    if (actorId !== this.props.alumnoId) {
      throw new DomainForbiddenError(
        'Solo el alumno destinatario puede aceptar la solicitud de vínculo (US-11).',
      );
    }
    if (this.props.estado !== 'PENDIENTE') {
      throw new DomainRuleViolationError(
        'Solo un vínculo pendiente puede aceptarse (US-11).',
      );
    }
    this.props.estado = 'ACTIVO';
    this.props.fechaInicio = fechaInicio ?? todayIso();
  }

  finalizar(actorId: string, fechaFin?: string): void {
    if (
      actorId !== this.props.entrenadorId &&
      actorId !== this.props.alumnoId
    ) {
      throw new DomainForbiddenError(
        'Solo el entrenador o el alumno del vínculo pueden finalizarlo (US-12).',
      );
    }
    if (this.props.estado === 'FINALIZADO') {
      throw new DomainRuleViolationError('El vínculo ya está finalizado.');
    }
    this.props.estado = 'FINALIZADO';
    this.props.fechaFin = fechaFin ?? todayIso();
  }
}
