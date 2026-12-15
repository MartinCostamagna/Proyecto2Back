/**
 * Base class for all domain errors in Mi Rutina.
 * Subclasses represent semantic failure categories mapped cleanly to HTTP statuses
 * by the presentation layer without leaking transport concerns into the domain.
 */
export abstract class DomainError extends Error {
  readonly code: string;

  protected constructor(message: string, code: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

/** Raised when a domain invariant or business rule (RN) is violated. */
export class DomainRuleViolationError extends DomainError {
  constructor(message: string, code = 'RULE_VIOLATION') {
    super(message, code);
  }
}

/** Raised when authentication fails or a token is invalid/revoked. */
export class DomainUnauthorizedError extends DomainError {
  constructor(message = 'Credenciales inválidas', code = 'UNAUTHORIZED') {
    super(message, code);
  }
}

/** Raised when an authenticated user lacks permission for a domain action. */
export class DomainForbiddenError extends DomainError {
  constructor(
    message = 'No tiene permisos para realizar esta acción',
    code = 'FORBIDDEN',
  ) {
    super(message, code);
  }
}

/** Raised when an expected aggregate or entity does not exist. */
export class DomainNotFoundError extends DomainError {
  constructor(message: string, code = 'NOT_FOUND') {
    super(message, code);
  }
}

/** Raised when an action conflicts with existing unique or state constraints. */
export class DomainConflictError extends DomainError {
  constructor(message: string, code = 'CONFLICT') {
    super(message, code);
  }
}
