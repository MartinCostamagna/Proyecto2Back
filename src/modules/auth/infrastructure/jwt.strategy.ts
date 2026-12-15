import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import {
  AuthenticatedUser,
  RolUsuario,
} from '../../../common/domain/authenticated-user';
import { DomainUnauthorizedError } from '../../../common/domain/domain-error';
import {
  ITokenRevocationRepository,
  TOKEN_REVOCATION_REPOSITORY,
} from '../domain/token-revocation.repository';

interface JwtPayload {
  sub: string;
  email: string;
  roles: RolUsuario[];
  jti: string;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @Inject(TOKEN_REVOCATION_REPOSITORY)
    private readonly revocationRepo: ITokenRevocationRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET', 'mi-rutina-dev-secret-key'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    if (!payload?.sub || !payload?.jti) {
      throw new DomainUnauthorizedError('Token de acceso inválido.');
    }

    const revoked = await this.revocationRepo.isRevoked(payload.jti);
    if (revoked) {
      throw new DomainUnauthorizedError(
        'La sesión fue cerrada. Inicie sesión nuevamente.',
      );
    }

    return {
      id: payload.sub,
      email: payload.email,
      roles: payload.roles ?? [],
      jti: payload.jti,
      exp: payload.exp,
    };
  }
}
