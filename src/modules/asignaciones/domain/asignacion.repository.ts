import { Asignacion } from './asignacion.entity';

export const ASIGNACION_REPOSITORY = Symbol('ASIGNACION_REPOSITORY');

export interface IAsignacionRepository {
  findById(id: string): Promise<Asignacion | null>;
  findActiveByAlumno(alumnoId: string): Promise<Asignacion | null>;
  save(asignacion: Asignacion): Promise<Asignacion>;
  saveReplacingActive(
    nueva: Asignacion,
    anterior?: Asignacion | null,
  ): Promise<Asignacion>;
  finalizeActiveByAlumnoAndAsignador(
    alumnoId: string,
    asignadorId: string,
    fechaFin: string,
  ): Promise<void>;
}
