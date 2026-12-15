import { SesionEntrenamiento } from './sesion.entity';

export const SESION_REPOSITORY = Symbol('SESION_REPOSITORY');

export interface ISesionRepository {
  findById(id: string): Promise<SesionEntrenamiento | null>;
  findInProgressByAlumno(alumnoId: string): Promise<SesionEntrenamiento | null>;
  findByAlumno(alumnoId: string): Promise<SesionEntrenamiento[]>;
  findFinishedByAlumno(alumnoId: string): Promise<SesionEntrenamiento[]>;
  save(sesion: SesionEntrenamiento): Promise<SesionEntrenamiento>;
}
