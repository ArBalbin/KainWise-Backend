import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

/** Uniform JSON errors: { statusCode, message, error, path, timestamp }. Maps MySQL errors to 4xx. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private logger = new Logger('Exception');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse();
    const req = ctx.getRequest();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Internal server error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse() as any;
      message = typeof body === 'string' ? body : body.message ?? exception.message;
    } else if (exception instanceof QueryFailedError) {
      const code = (exception as any).code as string;
      if (code === 'ER_DUP_ENTRY') {
        status = HttpStatus.CONFLICT;
        message = 'Record already exists';
      } else if (code === 'ER_NO_REFERENCED_ROW_2') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Referenced record does not exist';
      } else if (code === 'ER_ROW_IS_REFERENCED_2') {
        status = HttpStatus.CONFLICT;
        message = 'Record is still in use and cannot be deleted';
      } else if (code === 'ER_CHECK_CONSTRAINT_VIOLATED') {
        status = HttpStatus.BAD_REQUEST;
        message = 'Value violates a database constraint (e.g. negative price)';
      } else {
        this.logger.error(exception.message);
      }
    } else {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }

    res.status(status).json({
      statusCode: status,
      message,
      error: HttpStatus[status] ?? 'Error',
      path: req.url,
      timestamp: new Date().toISOString(),
    });
  }
}
