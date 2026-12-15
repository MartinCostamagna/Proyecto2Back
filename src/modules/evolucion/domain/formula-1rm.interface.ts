export const FORMULA_1RM = Symbol('FORMULA_1RM');

export interface IFormula1RM {
  readonly maxRepeticionesAplicables: number;
  calcular(pesoKg: number, repeticiones: number): number | null;
}
