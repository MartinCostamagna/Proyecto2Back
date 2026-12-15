import { Module } from '@nestjs/common';
import { EjerciciosModule } from '../ejercicios/ejercicios.module';
import { SesionesModule } from '../sesiones/sesiones.module';
import { VinculosModule } from '../vinculos/vinculos.module';
import { ConsultarEvolucionUseCase } from './application/consultar-evolucion.use-case';
import { ListarEjerciciosEvolucionUseCase } from './application/listar-ejercicios-evolucion.use-case';
import { CalculadorEvolucionService } from './domain/calculador-evolucion.service';
import { EpleyFormula1RM } from './domain/epley-formula-1rm';
import { FORMULA_1RM } from './domain/formula-1rm.interface';
import { EvolucionController } from './presentation/evolucion.controller';

@Module({
  imports: [SesionesModule, EjerciciosModule, VinculosModule],
  controllers: [EvolucionController],
  providers: [
    CalculadorEvolucionService,
    ListarEjerciciosEvolucionUseCase,
    ConsultarEvolucionUseCase,
    {
      provide: FORMULA_1RM,
      useClass: EpleyFormula1RM,
    },
  ],
})
export class EvolucionModule {}
