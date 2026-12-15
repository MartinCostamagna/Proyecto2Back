import { Inject, Injectable } from '@nestjs/common';
import { RolUsuario } from '../../../common/domain/authenticated-user';
import {
  DomainConflictError,
  DomainRuleViolationError,
} from '../../../common/domain/domain-error';
import { Usuario, UsuarioPublico } from '../../usuarios/domain/usuario.entity';
import {
  IUsuarioRepository,
  USUARIO_REPOSITORY,
} from '../../usuarios/domain/usuario.repository';
import {
  IPasswordHasher,
  PASSWORD_HASHER,
} from '../domain/password-hasher.port';

export interface RegistrarUsuarioCommand {
  nombre: string;
  apellido: string;
  fechaNacimiento: string;
  email: string;
  password: string;
  roles: RolUsuario[];
}

@Injectable()
export class RegistrarUsuarioUseCase {
  constructor(
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: IUsuarioRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: IPasswordHasher,
  ) {}

  async execute(cmd: RegistrarUsuarioCommand): Promise<UsuarioPublico> {
    if (!cmd.password || cmd.password.trim().length < 6) {
      throw new DomainRuleViolationError(
        'La contraseña es obligatoria y debe tener al menos 6 caracteres (RN-47).',
      );
    }

    const emailNorm = cmd.email?.trim().toLowerCase() ?? '';
    if (emailNorm) {
      const existing = await this.usuarioRepo.findByEmail(emailNorm);
      if (existing) {
        throw new DomainConflictError(
          'El correo electrónico ya se encuentra registrado (RN-48).',
        );
      }
    }

    const passwordHash = await this.passwordHasher.hash(cmd.password);
    const usuario = Usuario.crear({
      nombre: cmd.nombre,
      apellido: cmd.apellido,
      fechaNacimiento: cmd.fechaNacimiento,
      email: cmd.email,
      passwordHash,
      roles: cmd.roles,
    });

    const saved = await this.usuarioRepo.save(usuario);
    return saved.toPublico();
  }
}
