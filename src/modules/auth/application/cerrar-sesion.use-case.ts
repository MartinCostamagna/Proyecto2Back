import { Inject, Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '../../../common/domain/authenticated-user';
import {
  ITokenRevocationRepository,
  TOKEN_REVOCATION_REPOSITORY,
} from '../domain/token-revocation.repository';

@Injectable()
export class CerrarSesionUseCase {
  constructor(
    @Inject(TOKEN_REVOCATION_REPOSITORY)
    private readonly revocationRepo: ITokenRevocationRepository,
  ) {}

  async execute(user: AuthenticatedUser): Promise<{ message: string }> {
    const expiraEn = user.exp
      ? new Date(user.exp * 1000)
      : new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.revocationRepo.revoke(user.jti, expiraEn);
    return { message: 'Sesión cerrada correctamente.' };
  }
}
