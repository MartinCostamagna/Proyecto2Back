import { Vinculo } from './vinculo.entity';

export const VINCULO_REPOSITORY = Symbol('VINCULO_REPOSITORY');

export interface IVinculoRepository {
  findById(id: string): Promise<Vinculo | null>;
  findPendingOrActive(
    entrenadorId: string,
    alumnoId: string,
  ): Promise<Vinculo | null>;
  hasActiveLink(entrenadorId: string, alumnoId: string): Promise<boolean>;
  findByEntrenador(entrenadorId: string): Promise<Vinculo[]>;
  findByAlumno(alumnoId: string): Promise<Vinculo[]>;
  save(vinculo: Vinculo): Promise<Vinculo>;
}
