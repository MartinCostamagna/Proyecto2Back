export type RolUsuario = 'ENTRENADOR' | 'ALUMNO';

export const ROLES_USUARIO: readonly RolUsuario[] = ['ENTRENADOR', 'ALUMNO'];

export interface AuthenticatedUser {
  id: string;
  email: string;
  roles: RolUsuario[];
  jti: string;
  exp?: number;
}
