import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { USUARIO_REPOSITORY } from './domain/usuario.repository';
import { TypeOrmUsuarioRepository } from './infrastructure/typeorm-usuario.repository';
import { UsuarioOrmEntity } from './infrastructure/usuario.orm-entity';

@Module({
  imports: [TypeOrmModule.forFeature([UsuarioOrmEntity])],
  providers: [
    {
      provide: USUARIO_REPOSITORY,
      useClass: TypeOrmUsuarioRepository,
    },
  ],
  exports: [USUARIO_REPOSITORY],
})
export class UsuariosModule {}
