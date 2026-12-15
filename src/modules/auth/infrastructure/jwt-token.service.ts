import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ITokenService, TokenPayloadInput } from '../domain/token-service.port';

@Injectable()
export class JwtTokenService implements ITokenService {
  constructor(private readonly jwtService: JwtService) {}

  async sign(payload: TokenPayloadInput): Promise<string> {
    return this.jwtService.signAsync({
      sub: payload.sub,
      email: payload.email,
      roles: payload.roles,
      jti: randomUUID(),
    });
  }
}
