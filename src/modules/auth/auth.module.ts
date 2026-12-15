import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { CerrarSesionUseCase } from './application/cerrar-sesion.use-case';
import { IniciarSesionUseCase } from './application/iniciar-sesion.use-case';
import { ObtenerPerfilUseCase } from './application/obtener-perfil.use-case';
import { RegistrarUsuarioUseCase } from './application/registrar-usuario.use-case';
import { PASSWORD_HASHER } from './domain/password-hasher.port';
import { TOKEN_REVOCATION_REPOSITORY } from './domain/token-revocation.repository';
import { TOKEN_SERVICE } from './domain/token-service.port';
import { BcryptPasswordHasher } from './infrastructure/bcrypt-password-hasher';
import { JwtStrategy } from './infrastructure/jwt.strategy';
import { JwtTokenService } from './infrastructure/jwt-token.service';
import { TokenRevocadoOrmEntity } from './infrastructure/token-revocado.orm-entity';
import { TypeOrmTokenRevocationRepository } from './infrastructure/typeorm-token-revocation.repository';
import { AuthController } from './presentation/auth.controller';

@Module({
  imports: [
    UsuariosModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    TypeOrmModule.forFeature([TokenRevocadoOrmEntity]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET', 'mi-rutina-dev-secret-key'),
        signOptions: {
          expiresIn: config.get<string>('JWT_EXPIRES_IN', '1d') as never,
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    RegistrarUsuarioUseCase,
    IniciarSesionUseCase,
    CerrarSesionUseCase,
    ObtenerPerfilUseCase,
    JwtStrategy,
    {
      provide: PASSWORD_HASHER,
      useClass: BcryptPasswordHasher,
    },
    {
      provide: TOKEN_SERVICE,
      useClass: JwtTokenService,
    },
    {
      provide: TOKEN_REVOCATION_REPOSITORY,
      useClass: TypeOrmTokenRevocationRepository,
    },
  ],
  exports: [JwtModule, PassportModule],
})
export class AuthModule {}
