import { Ejercicio } from './ejercicio.entity';

export const EJERCICIO_REPOSITORY = Symbol('EJERCICIO_REPOSITORY');

export interface EjercicioFiltro {
  grupoMuscular?: string;
  q?: string;
  incluirDadosDeBaja?: boolean;
}

export interface IEjercicioRepository {
  findAll(filtro?: EjercicioFiltro): Promise<Ejercicio[]>;
  findById(id: string): Promise<Ejercicio | null>;
  findByIds(ids: string[]): Promise<Ejercicio[]>;
  findByNombreIgnoreCase(nombre: string): Promise<Ejercicio | null>;
  isUsed(id: string): Promise<boolean>;
  usedIds(ids: string[]): Promise<Set<string>>;
  save(ejercicio: Ejercicio): Promise<Ejercicio>;
}
