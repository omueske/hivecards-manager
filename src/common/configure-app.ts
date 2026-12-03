import { INestApplication, ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import { DbExceptionFilter } from './db-exception.filter';

/**
 * Global request pipeline shared by main.ts and integration tests.
 *
 * - whitelist: strips every body property that is not declared on the DTO
 *   (prevents mass assignment such as overwriting `userId`)
 * - transform: bodies become DTO class instances so nested validation works
 */
export function configureApp(app: INestApplication) {
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  const { httpAdapter } = app.get(HttpAdapterHost);
  app.useGlobalFilters(new DbExceptionFilter(httpAdapter));
  app.use(cookieParser());
}
