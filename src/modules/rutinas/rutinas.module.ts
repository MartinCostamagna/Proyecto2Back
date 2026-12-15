import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EjerciciosModule } from '../ejercicios/ejercicios.module';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { ConsultarHistorialVersionesUseCase } from './application/consultar-historial-versiones.use-case';
import { CrearRutinaUseCase } from './application/crear-rutina.use-case';
import { EditarRutinaUseCase } from './application/editar-rutina.use-case';
import { ListarMisRutinasUseCase } from './application/listar-mis-rutinas.use-case';
import { ObtenerRutinaUseCase } from './application/obtener-rutina.use-case';
import { RUTINA_REPOSITORY } from './domain/rutina.repository';
import {
  DetalleEjercicioOrmEntity,
  DiaRutinaOrmEntity,
  RutinaOrmEntity,
  VersionRutinaOrmEntity,
} from './infrastructure/rutina.orm-entities';
import { TypeOrmRutinaRepository } from './infrastructure/typeorm-rutina.repository';
import { RutinasController } from './presentation/rutinas.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RutinaOrmEntity,
      VersionRutinaOrmEntity,
      DiaRutinaOrmEntity,
      DetalleEjercicioOrmEntity,
    ]),
    EjerciciosModule,
    UsuariosModule,
  ],
  controllers: [RutinasController],
  providers: [
    CrearRutinaUseCase,
    EditarRutinaUseCase,
    ListarMisRutinasUseCase,
    ObtenerRutinaUseCase,
    ConsultarHistorialVersionesUseCase,
    {
      provide: RUTINA_REPOSITORY,
      useClass: TypeOrmRutinaRepository,
    },
  ],
  exports: [RUTINA_REPOSITORY],
})
export class RutinasModule {}
