import { Rutina } from './rutina.entity';

export const RUTINA_REPOSITORY = Symbol('RUTINA_REPOSITORY');

export interface IRutinaRepository {
  findById(id: string): Promise<Rutina | null>;
  findByCreador(creadorId: string): Promise<Rutina[]>;
  save(rutina: Rutina): Promise<Rutina>;
  hasAnyAssignment(rutinaId: string): Promise<boolean>;
  countActiveAssignments(rutinaIds: string[]): Promise<Map<string, number>>;
  hasStudentExecutedRoutine(
    rutinaId: string,
    alumnoId: string,
  ): Promise<boolean>;
}
