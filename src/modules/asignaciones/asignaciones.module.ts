import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EjerciciosModule } from '../ejercicios/ejercicios.module';
import { RutinasModule } from '../rutinas/rutinas.module';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { VinculosModule } from '../vinculos/vinculos.module';
import { AsignarRutinaUseCase } from './application/asignar-rutina.use-case';
import { ObtenerAsignacionActivaUseCase } from './application/obtener-asignacion-activa.use-case';
import { ASIGNACION_REPOSITORY } from './domain/asignacion.repository';
import { AsignacionOrmEntity } from './infrastructure/asignacion.orm-entity';
import { TypeOrmAsignacionRepository } from './infrastructure/typeorm-asignacion.repository';
import { AsignacionesController } from './presentation/asignaciones.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([AsignacionOrmEntity]),
    RutinasModule,
    EjerciciosModule,
    UsuariosModule,
    forwardRef(() => VinculosModule),
  ],
  controllers: [AsignacionesController],
  providers: [
    AsignarRutinaUseCase,
    ObtenerAsignacionActivaUseCase,
    {
      provide: ASIGNACION_REPOSITORY,
      useClass: TypeOrmAsignacionRepository,
    },
  ],
  exports: [ASIGNACION_REPOSITORY],
})
export class AsignacionesModule {}
