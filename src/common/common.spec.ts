import { ArgumentsHost, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  DomainConflictError,
  DomainError,
  DomainForbiddenError,
  DomainNotFoundError,
  DomainRuleViolationError,
  DomainUnauthorizedError,
} from './domain/domain-error';
import { DomainExceptionFilter } from './filters/domain-exception.filter';
import { RolesGuard } from './guards/roles.guard';

class UnknownDomainError extends DomainError {
  constructor(message: string) {
    super(message, 'UNKNOWN_DOMAIN_ERROR');
  }
}

describe('Common filters & guards', () => {
  describe('DomainExceptionFilter', () => {
    const filter = new DomainExceptionFilter();

    function makeHost() {
      const json = jest.fn();
      const status = jest.fn().mockReturnValue({ json });
      const host = {
        switchToHttp: () => ({
          getResponse: () => ({ status }),
        }),
      } as unknown as ArgumentsHost;
      return { host, status, json };
    }

    it('mapea cada subclase de DomainError al código HTTP esperado', () => {
      const cases: Array<[DomainError, number]> = [
        [new DomainRuleViolationError('Regla violada'), 400],
        [new DomainUnauthorizedError('No autorizado'), 401],
        [new DomainForbiddenError('Prohibido'), 403],
        [new DomainNotFoundError('No encontrado'), 404],
        [new DomainConflictError('Conflicto'), 409],
        [new UnknownDomainError('Otro'), 422],
      ];

      for (const [error, expectedStatus] of cases) {
        const { host, status, json } = makeHost();
        filter.catch(error, host);
        expect(status).toHaveBeenCalledWith(expectedStatus);
        expect(json).toHaveBeenCalledWith(
          expect.objectContaining({
            statusCode: expectedStatus,
            code: error.code,
            message: error.message,
          }),
        );
      }
    });
  });

  describe('RolesGuard', () => {
    function makeContext(user?: {
      id: string;
      email: string;
      roles: string[];
      jti: string;
    }) {
      return {
        getHandler: () => (() => undefined) as unknown,
        getClass: () => class Dummy {},
        switchToHttp: () => ({
          getRequest: () => ({ user }),
        }),
      } as unknown as ExecutionContext;
    }

    it('permite el acceso cuando no hay roles requeridos', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(undefined),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);
      expect(guard.canActivate(makeContext())).toBe(true);
    });

    it('deniega cuando no hay usuario en la request y lanza Forbidden si no tiene el rol', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(['ENTRENADOR']),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);

      expect(guard.canActivate(makeContext(undefined))).toBe(false);
      expect(() =>
        guard.canActivate(
          makeContext({
            id: 'u1',
            email: 'a@demo.com',
            roles: ['ALUMNO'],
            jti: 'j1',
          }),
        ),
      ).toThrow(DomainForbiddenError);
    });

    it('permite el acceso cuando el usuario posee al menos un rol requerido', () => {
      const reflector = {
        getAllAndOverride: jest.fn().mockReturnValue(['ENTRENADOR']),
      } as unknown as Reflector;
      const guard = new RolesGuard(reflector);

      expect(
        guard.canActivate(
          makeContext({
            id: 'u1',
            email: 't@demo.com',
            roles: ['ENTRENADOR', 'ALUMNO'],
            jti: 'j1',
          }),
        ),
      ).toBe(true);
    });
  });
});
