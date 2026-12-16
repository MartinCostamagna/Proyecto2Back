import { randomUUID } from 'node:crypto';
import {
  DomainForbiddenError,
  DomainRuleViolationError,
} from '../../../common/domain/domain-error';

export type EstadoVersionRutina = 'VIGENTE' | 'HISTORICA';

export interface DetalleEjercicioInput {
  ejercicioId: string;
  orden: number;
  series: number;
  repeticionesObjetivo: number;
  rpe?: number | null;
  cargaSugerida?: number | null;
}

export interface DiaRutinaInput {
  nombre: string;
  orden: number;
  detalles: DetalleEjercicioInput[];
}

export interface DetalleEjercicio {
  id: string;
  ejercicioId: string;
  orden: number;
  series: number;
  repeticionesObjetivo: number;
  rpe: number | null;
  cargaSugerida: number | null;
}

export interface DiaRutina {
  id: string;
  nombre: string;
  orden: number;
  detalles: DetalleEjercicio[];
}

export interface VersionRutina {
  id: string;
  numeroVersion: number;
  estado: EstadoVersionRutina;
  creadorId: string;
  fechaCreacion: Date;
  dias: DiaRutina[];
}

export interface RutinaProps {
  id: string;
  nombre: string;
  creadorId: string;
  creadoEn: Date;
  versiones: VersionRutina[];
}

function buildValidatedDias(diasInput: DiaRutinaInput[]): DiaRutina[] {
  if (!diasInput || diasInput.length === 0) {
    throw new DomainRuleViolationError(
      'Una rutina debe tener al menos un día o bloque (RN-07).',
    );
  }

  const dayOrders = new Set<number>();
  const dias: DiaRutina[] = [];

  for (const d of diasInput) {
    const nombreDia = d.nombre?.trim() ?? '';
    if (!nombreDia) {
      throw new DomainRuleViolationError(
        'Cada día de la rutina debe tener un nombre (RN-07).',
      );
    }
    if (!Number.isInteger(d.orden) || d.orden <= 0) {
      throw new DomainRuleViolationError(
        'La posición de cada día debe ser un entero positivo (RN-09).',
      );
    }
    if (dayOrders.has(d.orden)) {
      throw new DomainRuleViolationError(
        'Los días de una versión no pueden tener posiciones repetidas (RN-09).',
      );
    }
    dayOrders.add(d.orden);

    if (!d.detalles || d.detalles.length === 0) {
      throw new DomainRuleViolationError(
        `El día "${nombreDia}" debe contener al menos un detalle de ejercicio (RN-08).`,
      );
    }

    const detailOrders = new Set<number>();
    const detalles: DetalleEjercicio[] = [];

    for (const det of d.detalles) {
      if (!det.ejercicioId) {
        throw new DomainRuleViolationError(
          `El día "${nombreDia}" contiene un detalle sin ejercicio asignado.`,
        );
      }
      if (!Number.isInteger(det.orden) || det.orden <= 0) {
        throw new DomainRuleViolationError(
          'La posición de cada ejercicio dentro de un día debe ser un entero positivo (RN-09).',
        );
      }
      if (detailOrders.has(det.orden)) {
        throw new DomainRuleViolationError(
          `El día "${nombreDia}" tiene posiciones de ejercicio repetidas (RN-09).`,
        );
      }
      detailOrders.add(det.orden);

      if (!Number.isInteger(det.series) || det.series <= 0) {
        throw new DomainRuleViolationError(
          'El número de series debe ser un entero mayor a cero (RN-10).',
        );
      }
      if (
        !Number.isInteger(det.repeticionesObjetivo) ||
        det.repeticionesObjetivo <= 0
      ) {
        throw new DomainRuleViolationError(
          'Las repeticiones o duración objetivo deben ser un entero mayor a cero (RN-10).',
        );
      }

      let rpe: number | null = null;
      if (det.rpe !== undefined && det.rpe !== null) {
        if (Number.isNaN(det.rpe) || det.rpe < 1 || det.rpe > 10) {
          throw new DomainRuleViolationError(
            'El RPE debe estar entre 1 y 10 (RN-11).',
          );
        }
        rpe = Number(det.rpe);
      }

      let cargaSugerida: number | null = null;
      if (det.cargaSugerida !== undefined && det.cargaSugerida !== null) {
        if (Number.isNaN(det.cargaSugerida) || det.cargaSugerida < 0) {
          throw new DomainRuleViolationError(
            'La carga sugerida no puede ser negativa.',
          );
        }
        cargaSugerida = Number(det.cargaSugerida);
      }

      detalles.push({
        id: randomUUID(),
        ejercicioId: det.ejercicioId,
        orden: det.orden,
        series: det.series,
        repeticionesObjetivo: det.repeticionesObjetivo,
        rpe,
        cargaSugerida,
      });
    }

    detalles.sort((a, b) => a.orden - b.orden);
    dias.push({
      id: randomUUID(),
      nombre: nombreDia,
      orden: d.orden,
      detalles,
    });
  }

  dias.sort((a, b) => a.orden - b.orden);
  return dias;
}

/**
 * Aggregate root for Rutina (owns VersionRutina, DiaRutina, and DetalleEjercicio).
 * Enforces RN-07..RN-12 and RN-39..RN-44.
 */
export class Rutina {
  private constructor(private readonly props: RutinaProps) {}

  static crear(params: {
    id?: string;
    nombre: string;
    creadorId: string;
    dias: DiaRutinaInput[];
    creadoEn?: Date;
  }): Rutina {
    const nombre = params.nombre?.trim() ?? '';
    if (!nombre) {
      throw new DomainRuleViolationError(
        'El nombre de la rutina es obligatorio (RN-07).',
      );
    }

    const dias = buildValidatedDias(params.dias);
    const now = params.creadoEn ?? new Date();

    return new Rutina({
      id: params.id ?? randomUUID(),
      nombre,
      creadorId: params.creadorId,
      creadoEn: now,
      versiones: [
        {
          id: randomUUID(),
          numeroVersion: 1,
          estado: 'VIGENTE',
          creadorId: params.creadorId,
          fechaCreacion: now,
          dias,
        },
      ],
    });
  }

  static reconstituir(props: RutinaProps): Rutina {
    return new Rutina({
      ...props,
      versiones: [...props.versiones].sort(
        (a, b) => a.numeroVersion - b.numeroVersion,
      ),
    });
  }

  get id(): string {
    return this.props.id;
  }

  get nombre(): string {
    return this.props.nombre;
  }

  get creadorId(): string {
    return this.props.creadorId;
  }

  get creadoEn(): Date {
    return this.props.creadoEn;
  }

  get versiones(): VersionRutina[] {
    return this.props.versiones.map((v) => ({
      ...v,
      dias: v.dias.map((d) => ({
        ...d,
        detalles: d.detalles.map((det) => ({ ...det })),
      })),
    }));
  }

  obtenerVersionVigente(): VersionRutina {
    const vigente = this.props.versiones.find((v) => v.estado === 'VIGENTE');
    if (!vigente) {
      throw new DomainRuleViolationError(
        'La rutina no posee una versión vigente (RN-41).',
      );
    }
    return vigente;
  }

  obtenerTodosEjercicioIds(): string[] {
    const ids = new Set<string>();
    for (const v of this.props.versiones) {
      for (const d of v.dias) {
        for (const det of d.detalles) {
          ids.add(det.ejercicioId);
        }
      }
    }
    return Array.from(ids);
  }

  /**
   * Edits the routine according to RN-12, RN-39, RN-40, RN-41, RN-42:
   * - Only creator can edit.
   * - If never assigned, updates current vigente version in-place.
   * - Once assigned at least once, marks current vigente as HISTORICA and creates a new VIGENTE version.
   */
  editar(params: {
    actorId: string;
    nombre: string;
    dias: DiaRutinaInput[];
    yaFueAsignada: boolean;
  }): { versionCreada: boolean; numeroVersionVigente: number } {
    if (params.actorId !== this.props.creadorId) {
      throw new DomainForbiddenError(
        'Solo el creador de la rutina puede modificarla (RN-12).',
      );
    }

    const nombre = params.nombre?.trim() ?? '';
    if (!nombre) {
      throw new DomainRuleViolationError(
        'El nombre de la rutina es obligatorio (RN-07).',
      );
    }

    const nuevosDias = buildValidatedDias(params.dias);
    const vigenteActual = this.obtenerVersionVigente();
    this.props.nombre = nombre;

    if (!params.yaFueAsignada) {
      vigenteActual.dias = nuevosDias;
      return {
        versionCreada: false,
        numeroVersionVigente: vigenteActual.numeroVersion,
      };
    }

    vigenteActual.estado = 'HISTORICA';
    const siguienteNumero =
      Math.max(...this.props.versiones.map((v) => v.numeroVersion)) + 1;

    this.props.versiones.push({
      id: randomUUID(),
      numeroVersion: siguienteNumero,
      estado: 'VIGENTE',
      creadorId: params.actorId,
      fechaCreacion: new Date(),
      dias: nuevosDias,
    });

    return {
      versionCreada: true,
      numeroVersionVigente: siguienteNumero,
    };
  }
}
