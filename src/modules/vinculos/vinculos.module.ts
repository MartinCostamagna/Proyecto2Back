import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AsignacionesModule } from '../asignaciones/asignaciones.module';
import { RutinasModule } from '../rutinas/rutinas.module';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { AceptarVinculoUseCase } from './application/aceptar-vinculo.use-case';
import { FinalizarVinculoUseCase } from './application/finalizar-vinculo.use-case';
import { ListarVinculosUseCase } from './application/listar-vinculos.use-case';
import { SolicitarVinculoUseCase } from './application/solicitar-vinculo.use-case';
import { VINCULO_REPOSITORY } from './domain/vinculo.repository';
import { TypeOrmVinculoRepository } from './infrastructure/typeorm-vinculo.repository';
import { VinculoOrmEntity } from './infrastructure/vinculo.orm-entity';
import { VinculosController } from './presentation/vinculos.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([VinculoOrmEntity]),
    UsuariosModule,
    RutinasModule,
    forwardRef(() => AsignacionesModule),
  ],
  controllers: [VinculosController],
  providers: [
    SolicitarVinculoUseCase,
    AceptarVinculoUseCase,
    FinalizarVinculoUseCase,
    ListarVinculosUseCase,
    {
      provide: VINCULO_REPOSITORY,
      useClass: TypeOrmVinculoRepository,
    },
  ],
  exports: [VINCULO_REPOSITORY],
})
export class VinculosModule {}
