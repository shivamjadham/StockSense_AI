import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { sanitizeSensitiveText } from '../utils/log-sanitizer';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : null;

    let message = 'Internal server error';
    let errors: any = null;

    if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
    } else if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
      const resObj = exceptionResponse as any;
      message = resObj.message || message;
      errors = resObj.errors || (Array.isArray(resObj.message) ? resObj.message : null);
      if (Array.isArray(resObj.message)) {
        message = resObj.message[0] || 'Validation failed';
      }
    } else if (exception instanceof Error && process.env.NODE_ENV !== 'production') {
      // Mask sensitive tokens/URIs even in development error responses
      message = sanitizeSensitiveText(exception.message);
    }

    const rawErr = exception instanceof Error ? exception.message : String(exception);
    this.logger.error(
      `[${request.method}] ${request.url} - Status: ${status} - Error: ${sanitizeSensitiveText(rawErr)}`,
    );

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: status >= 500 && process.env.NODE_ENV === 'production' ? 'An unexpected server error occurred.' : message,
      errors,
    });
  }
}
