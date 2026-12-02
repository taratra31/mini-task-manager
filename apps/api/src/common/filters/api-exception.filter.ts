import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { ApiError } from '@kanban/shared';

interface MinimalRequest {
  url: string;
}

interface MinimalResponse {
  status(code: number): { json(body: unknown): void };
}

interface ResolvedError {
  status: number;
  message: string | string[];
  error: string;
}

const PRISMA_ERRORS: Record<string, ResolvedError> = {
  P2002: { status: HttpStatus.CONFLICT, message: 'Resource already exists', error: 'Conflict' },
  P2003: { status: HttpStatus.BAD_REQUEST, message: 'Invalid reference', error: 'Bad Request' },
  P2025: { status: HttpStatus.NOT_FOUND, message: 'Resource not found', error: 'Not Found' },
};

/**
 * Single place producing the shared `ApiError` body, including Nest
 * validation errors and unexpected Prisma failures.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const response = http.getResponse<MinimalResponse>();
    const request = http.getRequest<MinimalRequest>();
    const resolved = this.resolve(exception);

    if (resolved.status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `Unhandled error on ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ApiError = {
      statusCode: resolved.status,
      message: resolved.message,
      error: resolved.error,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    response.status(resolved.status).json(body);
  }

  private resolve(exception: unknown): ResolvedError {
    if (exception instanceof HttpException) {
      return this.resolveHttpException(exception);
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const known = PRISMA_ERRORS[exception.code];
      if (known) {
        return known;
      }
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
      error: 'Internal Server Error',
    };
  }

  private resolveHttpException(exception: HttpException): ResolvedError {
    const status = exception.getStatus();
    const payload = exception.getResponse();

    if (typeof payload === 'string') {
      return { status, message: payload, error: exception.name };
    }

    const { message, error } = payload as { message?: string | string[]; error?: string };

    return {
      status,
      message: message ?? exception.message,
      error: error ?? exception.name,
    };
  }
}
