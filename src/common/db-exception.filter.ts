import { ArgumentsHost, Catch, HttpStatus } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Error as MongooseError } from 'mongoose';

/**
 * Maps invalid client input that only surfaces at the database layer
 * (malformed ObjectIds, schema validation errors) to HTTP 400 instead of 500.
 * Everything else is handled by Nest's default exception filter.
 */
@Catch()
export class DbExceptionFilter extends BaseExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    if (isClientInputError(exception)) {
      const res = host.switchToHttp().getResponse();
      res.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'invalid input',
        error: 'Bad Request',
      });
      return;
    }
    super.catch(exception, host);
  }
}

export function isClientInputError(exception: unknown): boolean {
  if (exception instanceof MongooseError.CastError) return true;
  if (exception instanceof MongooseError.ValidationError) return true;
  // thrown by `new Types.ObjectId(<invalid>)`
  return (exception as any)?.name === 'BSONError';
}
