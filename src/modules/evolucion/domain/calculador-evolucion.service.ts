import { Inject, Injectable } from '@nestjs/common';
import {
  Ejercicio,
  TipoRegistroEjercicio,
} from '../../ejercicios/domain/ejercicio.entity';
import { SesionEntrenamiento } from '../../sesiones/domain/sesion.entity';
import { FORMULA_1RM, IFormula1RM } from './formula-1rm.interface';

export interface PuntoEvolucion {
  sesionId: string;
  fecha: Date;
  cargaMaximaKg: number | null;
  mejor1RMEstimadoKg: number | null;
  mejorDuracionSegundos: number | null;
  mejorSerie: {
    pesoKg: number;
    repeticiones: number;
  } | null;
  esRecordPersonal: boolean;
}

export interface ResultadoEvolucion {
  ejercicioId: string;
  ejercicioNombre: string;
  tipoRegistro: TipoRegistroEjercicio;
  resumen: {
    cargaMaximaHistoricaKg: number | null;
    fechaCargaMaxima: Date | null;
    maximo1RMEstimadoKg: number | null;
    mejorDuracionHistoricaSegundos: number | null;
    totalSesiones: number;
    totalRecords: number;
  };
  puntos: PuntoEvolucion[];
}

/**
 * Pure Domain Service deriving exercise progression on demand from finished sessions (RN-26..RN-28).
 */
@Injectable()
export class CalculadorEvolucionService {
  constructor(
    @Inject(FORMULA_1RM)
    private readonly formula1RM: IFormula1RM,
  ) {}

  calcular(
    ejercicio: Ejercicio,
    sesiones: SesionEntrenamiento[],
  ): ResultadoEvolucion {
    // RN-26: Exclusively finished sessions ordered chronologically.
    const finalizadas = sesiones
      .filter((s) => s.estaFinalizada())
      .sort((a, b) => a.fechaInicio.getTime() - b.fechaInicio.getTime());

    const puntos: PuntoEvolucion[] = [];
    let previoMaxCarga = -1;
    let previoMax1RM = -1;
    let previoMaxDuracion = -1;
    let fechaCargaMaxima: Date | null = null;
    let totalRecords = 0;

    for (const sesion of finalizadas) {
      const sets = sesion.series.filter((s) => s.ejercicioId === ejercicio.id);
      if (sets.length === 0) {
        continue;
      }

      if (ejercicio.tipoRegistro === 'TIEMPO') {
        const mejorDuracion = Math.max(...sets.map((s) => s.repeticiones));
        const esPR =
          previoMaxDuracion >= 0 && mejorDuracion > previoMaxDuracion;
        if (esPR) {
          totalRecords += 1;
        }
        if (mejorDuracion > previoMaxDuracion) {
          previoMaxDuracion = mejorDuracion;
          fechaCargaMaxima = sesion.fechaInicio;
        }

        puntos.push({
          sesionId: sesion.id,
          fecha: sesion.fechaInicio,
          cargaMaximaKg: null,
          mejor1RMEstimadoKg: null,
          mejorDuracionSegundos: mejorDuracion,
          mejorSerie: { pesoKg: 0, repeticiones: mejorDuracion },
          esRecordPersonal: esPR,
        });
        continue;
      }

      const cargaMaxima = Math.max(...sets.map((s) => s.pesoKg));
      let mejor1RM: number | null = null;
      let mejorSerie: { pesoKg: number; repeticiones: number } | null = null;

      for (const s of sets) {
        const est = this.formula1RM.calcular(s.pesoKg, s.repeticiones);
        if (est !== null && (mejor1RM === null || est > mejor1RM)) {
          mejor1RM = est;
          mejorSerie = { pesoKg: s.pesoKg, repeticiones: s.repeticiones };
        }
      }

      // RN-28: PR when estimated 1RM or max load strictly exceeds all prior values.
      const superaCarga = previoMaxCarga >= 0 && cargaMaxima > previoMaxCarga;
      const supera1RM =
        mejor1RM !== null && previoMax1RM >= 0 && mejor1RM > previoMax1RM;
      const esPR = superaCarga || supera1RM;

      if (esPR) {
        totalRecords += 1;
      }
      if (cargaMaxima > previoMaxCarga) {
        previoMaxCarga = cargaMaxima;
        fechaCargaMaxima = sesion.fechaInicio;
      }
      if (mejor1RM !== null && mejor1RM > previoMax1RM) {
        previoMax1RM = mejor1RM;
      }

      puntos.push({
        sesionId: sesion.id,
        fecha: sesion.fechaInicio,
        cargaMaximaKg: cargaMaxima,
        mejor1RMEstimadoKg: mejor1RM,
        mejorDuracionSegundos: null,
        mejorSerie,
        esRecordPersonal: esPR,
      });
    }

    return {
      ejercicioId: ejercicio.id,
      ejercicioNombre: ejercicio.nombre,
      tipoRegistro: ejercicio.tipoRegistro,
      resumen: {
        cargaMaximaHistoricaKg: previoMaxCarga >= 0 ? previoMaxCarga : null,
        fechaCargaMaxima,
        maximo1RMEstimadoKg: previoMax1RM >= 0 ? previoMax1RM : null,
        mejorDuracionHistoricaSegundos:
          previoMaxDuracion >= 0 ? previoMaxDuracion : null,
        totalSesiones: puntos.length,
        totalRecords,
      },
      puntos,
    };
  }
}
