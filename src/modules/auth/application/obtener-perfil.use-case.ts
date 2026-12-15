import { Inject, Injectable } from '@nestjs/common';
import { DomainNotFoundError } from '../../../common/domain/domain-error';
import { UsuarioPublico } from '../../usuarios/domain/usuario.entity';
import {
  IUsuarioRepository,
  USUARIO_REPOSITORY,
} from '../../usuarios/domain/usuario.repository';

@Injectable()
export class ObtenerPerfilUseCase {
  constructor(
    @Inject(USUARIO_REPOSITORY)
    private readonly usuarioRepo: IUsuarioRepository,
  ) {}

  async execute(usuarioId: string): Promise<UsuarioPublico> {
    const usuario = await this.usuarioRepo.findById(usuarioId);
    if (!usuario) {
      throw new DomainNotFoundError('Usuario no encontrado.');
    }
    return usuario.toPublico();
  }
}
