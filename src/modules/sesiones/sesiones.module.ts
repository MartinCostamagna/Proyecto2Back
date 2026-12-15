import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AsignacionesModule } from '../asignaciones/asignaciones.module';
import { EjerciciosModule } from '../ejercicios/ejercicios.module';
import { RutinasModule } from '../rutinas/rutinas.module';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { VinculosModule } from '../vinculos/vinculos.module';
import { ConsultarDetalleSesionUseCase } from './application/consultar-detalle-sesion.use-case';
import { ConsultarHistorialSesionesUseCase } from './application/consultar-historial-sesiones.use-case';
import { EditarSerieUseCase } from './application/editar-serie.use-case';
import { EliminarSerieUseCase } from './application/eliminar-serie.use-case';
import { FinalizarSesionUseCase } from './application/finalizar-sesion.use-case';
import { IniciarSesionEntrenamientoUseCase } from './application/iniciar-sesion-entrenamiento.use-case';
import { ObtenerSesionEnCursoUseCase } from './application/obtener-sesion-en-curso.use-case';
import { RegistrarSerieUseCase } from './application/registrar-serie.use-case';
import { SESION_REPOSITORY } from './domain/sesion.repository';
import {
  EjercicioPlanificadoOrmEntity,
  SerieRegistradaOrmEntity,
  SesionOrmEntity,
} from './infrastructure/sesion.orm-entities';
import { TypeOrmSesionRepository } from './infrastructure/typeorm-sesion.repository';
import { SesionesController } from './presentation/sesiones.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SesionOrmEntity,
      EjercicioPlanificadoOrmEntity,
      SerieRegistradaOrmEntity,
    ]),
    AsignacionesModule,
    RutinasModule,
    EjerciciosModule,
    VinculosModule,
    UsuariosModule,
  ],
  controllers: [SesionesController],
  providers: [
    IniciarSesionEntrenamientoUseCase,
    ObtenerSesionEnCursoUseCase,
    RegistrarSerieUseCase,
    EditarSerieUseCase,
    EliminarSerieUseCase,
    FinalizarSesionUseCase,
    ConsultarHistorialSesionesUseCase,
    ConsultarDetalleSesionUseCase,
    {
      provide: SESION_REPOSITORY,
      useClass: TypeOrmSesionRepository,
    },
  ],
  exports: [SESION_REPOSITORY],
})
export class SesionesModule {}
