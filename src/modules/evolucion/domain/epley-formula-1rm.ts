import { IFormula1RM } from './formula-1rm.interface';

/**
 * Epley 1RM estimation formula (RN-27): peso * (1 + reps / 30).
 * Restricted to sets with peso > 0 and reps <= 12 to preserve estimation accuracy.
 */
export class EpleyFormula1RM implements IFormula1RM {
  readonly maxRepeticionesAplicables = 12;

  calcular(pesoKg: number, repeticiones: number): number | null {
    if (
      pesoKg <= 0 ||
      repeticiones <= 0 ||
      repeticiones > this.maxRepeticionesAplicables
    ) {
      return null;
    }
    const estimado = pesoKg * (1 + repeticiones / 30);
    return Math.round(estimado * 10) / 10;
  }
}
