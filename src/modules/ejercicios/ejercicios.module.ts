import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { CrearEjercicioUseCase } from './application/crear-ejercicio.use-case';
import { DarDeBajaEjercicioUseCase } from './application/dar-de-baja-ejercicio.use-case';
import { EditarEjercicioUseCase } from './application/editar-ejercicio.use-case';
import { ListarEjerciciosUseCase } from './application/listar-ejercicios.use-case';
import { EJERCICIO_REPOSITORY } from './domain/ejercicio.repository';
import { EjercicioOrmEntity } from './infrastructure/ejercicio.orm-entity';
import { TypeOrmEjercicioRepository } from './infrastructure/typeorm-ejercicio.repository';
import { EjerciciosController } from './presentation/ejercicios.controller';

@Module({
  imports: [TypeOrmModule.forFeature([EjercicioOrmEntity]), UsuariosModule],
  controllers: [EjerciciosController],
  providers: [
    CrearEjercicioUseCase,
    ListarEjerciciosUseCase,
    EditarEjercicioUseCase,
    DarDeBajaEjercicioUseCase,
    {
      provide: EJERCICIO_REPOSITORY,
      useClass: TypeOrmEjercicioRepository,
    },
  ],
  exports: [EJERCICIO_REPOSITORY],
})
export class EjerciciosModule {}
