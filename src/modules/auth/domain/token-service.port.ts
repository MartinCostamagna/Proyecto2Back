import { RolUsuario } from '../../../common/domain/authenticated-user';

export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');

export interface TokenPayloadInput {
  sub: string;
  email: string;
  roles: RolUsuario[];
}

export interface ITokenService {
  sign(payload: TokenPayloadInput): Promise<string>;
}
