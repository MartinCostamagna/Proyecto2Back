import { randomUUID } from 'node:crypto';
import {
  DomainConflictError,
  DomainForbiddenError,
  DomainNotFoundError,
  DomainRuleViolationError,
} from '../../../common/domain/domain-error';
import { Ejercicio } from '../../ejercicios/domain/ejercicio.entity';
import { DiaRutina } from '../../rutinas/domain/rutina.entity';

export type EstadoSesion = 'EN_CURSO' | 'FINALIZADA';

export interface EjercicioPlanificado {
  id: string;
  ejercicioId: string;
  orden: number;
  seriesObjetivo: number;
  repeticionesObjetivo: number;
  rpe: number | null;
  cargaSugerida: number | null;
}

export interface SerieRegistrada {
  id: string;
  ejercicioId: string;
  numeroSerie: number;
  pesoKg: number;
  repeticiones: number;
}

export interface SesionEntrenamientoProps {
  id: string;
  alumnoId: string;
  asignacionId: string;
  rutinaId: string;
  versionRutinaId: string;
  numeroVersion: number;
  diaRutinaId: string;
  diaNombre: string;
  fechaInicio: Date;
  fechaFin: Date | null;
  estado: EstadoSesion;
  planificados: EjercicioPlanificado[];
  series: SerieRegistrada[];
}

export interface RegistrarSerieInput {
  pesoKg?: number;
  repeticiones: number;
}

/**
 * Aggregate root for a real workout session (RN-16..RN-23, RN-33..RN-36, RN-43..RN-44).
 * Owns immutable EjercicioPlanificado snapshots and atomic SerieRegistrada logs.
 */
export class SesionEntrenamiento {
  private constructor(private readonly props: SesionEntrenamientoProps) {}

  static iniciar(params: {
    id?: string;
    alumnoId: string;
    asignacionId: string;
    rutinaId: string;
    versionRutinaId: string;
    numeroVersion: number;
    dia: DiaRutina;
    fechaInicio?: Date;
  }): SesionEntrenamiento {
    const planificados: EjercicioPlanificado[] = [...params.dia.detalles]
      .sort((a, b) => a.orden - b.orden)
      .map((det) => ({
        id: randomUUID(),
        ejercicioId: det.ejercicioId,
        orden: det.orden,
        seriesObjetivo: det.series,
        repeticionesObjetivo: det.repeticionesObjetivo,
        rpe: det.rpe,
        cargaSugerida: det.cargaSugerida,
      }));

    return new SesionEntrenamiento({
      id: params.id ?? randomUUID(),
      alumnoId: params.alumnoId,
      asignacionId: params.asignacionId,
      rutinaId: params.rutinaId,
      versionRutinaId: params.versionRutinaId,
      numeroVersion: params.numeroVersion,
      diaRutinaId: params.dia.id,
      diaNombre: params.dia.nombre,
      fechaInicio: params.fechaInicio ?? new Date(),
      fechaFin: null,
      estado: 'EN_CURSO',
      planificados,
      series: [],
    });
  }

  static reconstituir(props: SesionEntrenamientoProps): SesionEntrenamiento {
    return new SesionEntrenamiento({
      ...props,
      planificados: [...props.planificados].sort((a, b) => a.orden - b.orden),
      series: [...props.series].sort((a, b) => a.numeroSerie - b.numeroSerie),
    });
  }

  get id(): string {
    return this.props.id;
  }

  get alumnoId(): string {
    return this.props.alumnoId;
  }

  get asignacionId(): string {
    return this.props.asignacionId;
  }

  get rutinaId(): string {
    return this.props.rutinaId;
  }

  get versionRutinaId(): string {
    return this.props.versionRutinaId;
  }

  get numeroVersion(): number {
    return this.props.numeroVersion;
  }

  get diaRutinaId(): string {
    return this.props.diaRutinaId;
  }

  get diaNombre(): string {
    return this.props.diaNombre;
  }

  get fechaInicio(): Date {
    return this.props.fechaInicio;
  }

  get fechaFin(): Date | null {
    return this.props.fechaFin;
  }

  get estado(): EstadoSesion {
    return this.props.estado;
  }

  get planificados(): EjercicioPlanificado[] {
    return this.props.planificados.map((p) => ({ ...p }));
  }

  get series(): SerieRegistrada[] {
    return this.props.series.map((s) => ({ ...s }));
  }

  estaEnCurso(): boolean {
    return this.props.estado === 'EN_CURSO';
  }

  estaFinalizada(): boolean {
    return this.props.estado === 'FINALIZADA';
  }

  private assertEditable(actorId: string): void {
    if (actorId !== this.props.alumnoId) {
      throw new DomainForbiddenError(
        'Solo el alumno dueño de la sesión puede modificar sus series.',
      );
    }
    if (this.estaFinalizada()) {
      throw new DomainConflictError(
        'La sesión está finalizada y es un registro inmutable (RN-22).',
      );
    }
  }

  private validateSetValues(
    ejercicio: Ejercicio,
    input: RegistrarSerieInput,
  ): { pesoKg: number; repeticiones: number } {
    if (!Number.isInteger(input.repeticiones) || input.repeticiones <= 0) {
      throw new DomainRuleViolationError(
        ejercicio.tipoRegistro === 'TIEMPO'
          ? 'La duración en segundos debe ser un entero mayor a cero (RN-03, RN-20).'
          : 'Las repeticiones deben ser un entero mayor a cero (RN-20).',
      );
    }

    if (ejercicio.tipoRegistro === 'TIEMPO') {
      return {
        pesoKg: 0,
        repeticiones: input.repeticiones,
      };
    }

    const pesoKg = Number(input.pesoKg ?? 0);
    if (Number.isNaN(pesoKg) || pesoKg < 0) {
      throw new DomainRuleViolationError(
        'El peso registrado (kg) no puede ser negativo (RN-20).',
      );
    }

    return {
      pesoKg: Math.round(pesoKg * 100) / 100,
      repeticiones: input.repeticiones,
    };
  }

  registrarSerie(
    actorId: string,
    ejercicio: Ejercicio,
    input: RegistrarSerieInput,
  ): SerieRegistrada {
    this.assertEditable(actorId);

    if (!ejercicio.estaActivo()) {
      throw new DomainRuleViolationError(
        `El ejercicio "${ejercicio.nombre}" está dado de baja y no puede registrarse (RN-04, RN-19, RN-43).`,
      );
    }

    const { pesoKg, repeticiones } = this.validateSetValues(ejercicio, input);
    const existentes = this.props.series.filter(
      (s) => s.ejercicioId === ejercicio.id,
    );
    const siguienteNumero = existentes.length + 1;

    const serie: SerieRegistrada = {
      id: randomUUID(),
      ejercicioId: ejercicio.id,
      numeroSerie: siguienteNumero,
      pesoKg,
      repeticiones,
    };

    this.props.series.push(serie);
    return { ...serie };
  }

  editarSerie(
    actorId: string,
    serieId: string,
    ejercicio: Ejercicio,
    input: RegistrarSerieInput,
  ): SerieRegistrada {
    this.assertEditable(actorId);

    const serie = this.props.series.find((s) => s.id === serieId);
    if (!serie) {
      throw new DomainNotFoundError('Serie no encontrada en la sesión.');
    }

    const { pesoKg, repeticiones } = this.validateSetValues(ejercicio, input);
    serie.pesoKg = pesoKg;
    serie.repeticiones = repeticiones;

    return { ...serie };
  }

  eliminarSerie(actorId: string, serieId: string): void {
    this.assertEditable(actorId);

    const target = this.props.series.find((s) => s.id === serieId);
    if (!target) {
      throw new DomainNotFoundError('Serie no encontrada en la sesión.');
    }

    this.props.series = this.props.series.filter((s) => s.id !== serieId);
    this.renumerarEjercicio(target.ejercicioId);
  }

  private renumerarEjercicio(ejercicioId: string): void {
    const delEjercicio = this.props.series
      .filter((s) => s.ejercicioId === ejercicioId)
      .sort((a, b) => a.numeroSerie - b.numeroSerie);
    delEjercicio.forEach((s, idx) => {
      s.numeroSerie = idx + 1;
    });
  }

  finalizar(actorId: string, fechaFin?: Date): void {
    this.assertEditable(actorId);

    const fin = fechaFin ?? new Date();
    if (fin.getTime() < this.props.fechaInicio.getTime()) {
      throw new DomainRuleViolationError(
        'La hora de fin de la sesión no puede ser anterior a la de inicio (RN-18).',
      );
    }

    this.props.fechaFin = fin;
    this.props.estado = 'FINALIZADA';
  }

  /**
   * Derives unplanned exercises by checking which series lack an EjercicioPlanificado
   * in this session (RN-44: derived, never persisted).
   */
  obtenerEjerciciosNoPrevistosIds(): string[] {
    const planificadosSet = new Set(
      this.props.planificados.map((p) => p.ejercicioId),
    );
    const extras = new Set<string>();
    for (const s of this.props.series) {
      if (!planificadosSet.has(s.ejercicioId)) {
        extras.add(s.ejercicioId);
      }
    }
    return Array.from(extras);
  }

  volumenTotalKg(): number {
    return (
      Math.round(
        this.props.series.reduce(
          (acc, s) => acc + s.pesoKg * s.repeticiones,
          0,
        ) * 100,
      ) / 100
    );
  }
}
