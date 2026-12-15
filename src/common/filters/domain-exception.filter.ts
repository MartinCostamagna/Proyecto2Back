import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import {
  DomainConflictError,
  DomainError,
  DomainForbiddenError,
  DomainNotFoundError,
  DomainRuleViolationError,
  DomainUnauthorizedError,
} from '../domain/domain-error';

@Catch(DomainError)
export class DomainExceptionFilter implements ExceptionFilter {
  catch(exception: DomainError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = this.resolveStatus(exception);

    response.status(status).json({
      statusCode: status,
      code: exception.code,
      message: exception.message,
      timestamp: new Date().toISOString(),
    });
  }

  private resolveStatus(exception: DomainError): number {
    if (exception instanceof DomainRuleViolationError) {
      return HttpStatus.BAD_REQUEST;
    }
    if (exception instanceof DomainUnauthorizedError) {
      return HttpStatus.UNAUTHORIZED;
    }
    if (exception instanceof DomainForbiddenError) {
      return HttpStatus.FORBIDDEN;
    }
    if (exception instanceof DomainNotFoundError) {
      return HttpStatus.NOT_FOUND;
    }
    if (exception instanceof DomainConflictError) {
      return HttpStatus.CONFLICT;
    }
    return HttpStatus.UNPROCESSABLE_ENTITY;
  }
}
