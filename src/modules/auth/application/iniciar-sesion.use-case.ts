import { Inject, Injectable } from '@nestjs/common';
import {
  DomainRuleViolationError,
  DomainUnauthorizedError,
} from '../../../common/domain/domain-error';
import { UsuarioPublico } from '../../usuarios/domain/usuario.entity';
import {
  IUsuarioRepository,
  USUARIO_REPOSITORY,
} from '../../usuarios/domain/usuario.repository';
import {
  IPasswordHasher,
  PASSWORD_HASHER,
} from '../domain/password-hasher.port';
import { ITokenService, TOKEN_SERVICE } from '../domain/token-service.port';

export interface IniciarSesionCommand {
  email: string;
  password: string;
}

export interface IniciarSesionResult {
  accessToken: string;
  user: UsuarioPublico;
}

@Injectable()
export class IniciarSesionUseCase {
  constructor(
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: IUsuarioRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: IPasswordHasher,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: ITokenService,
  ) {}

  async execute(cmd: IniciarSesionCommand): Promise<IniciarSesionResult> {
    const email = cmd.email?.trim().toLowerCase() ?? '';
    const password = cmd.password ?? '';

    if (!email || !password) {
      throw new DomainRuleViolationError(
        'Debe ingresar el correo electrónico y la contraseña (RN-51).',
      );
    }

    const usuario = await this.usuarioRepo.findByEmail(email);
    if (!usuario) {
      throw new DomainUnauthorizedError(
        'Correo electrónico o contraseña incorrectos (RN-51).',
      );
    }

    const matches = await this.passwordHasher.compare(
      password,
      usuario.passwordHash,
    );
    if (!matches) {
      throw new DomainUnauthorizedError(
        'Correo electrónico o contraseña incorrectos (RN-51).',
      );
    }

    const accessToken = await this.tokenService.sign({
      sub: usuario.id,
      email: usuario.email,
      roles: usuario.roles,
    });

    return {
      accessToken,
      user: usuario.toPublico(),
    };
  }
}
