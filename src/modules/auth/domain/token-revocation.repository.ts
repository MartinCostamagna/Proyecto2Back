export const TOKEN_REVOCATION_REPOSITORY = Symbol(
  'TOKEN_REVOCATION_REPOSITORY',
);

export interface ITokenRevocationRepository {
  revoke(jti: string, expiraEn: Date): Promise<void>;
  isRevoked(jti: string): Promise<boolean>;
}
