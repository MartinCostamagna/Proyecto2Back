import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { AsignacionesModule } from './modules/asignaciones/asignaciones.module';
import { AuthModule } from './modules/auth/auth.module';
import { EjerciciosModule } from './modules/ejercicios/ejercicios.module';
import { EvolucionModule } from './modules/evolucion/evolucion.module';
import { RutinasModule } from './modules/rutinas/rutinas.module';
import { SesionesModule } from './modules/sesiones/sesiones.module';
import { UsuariosModule } from './modules/usuarios/usuarios.module';
import { VinculosModule } from './modules/vinculos/vinculos.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    UsuariosModule,
    AuthModule,
    EjerciciosModule,
    RutinasModule,
    VinculosModule,
    AsignacionesModule,
    SesionesModule,
    EvolucionModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
