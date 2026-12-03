// Load .env BEFORE any other import: modules read process.env at import time
// (e.g. MongooseModule.forRoot(process.env.MONGODB_URI) in AppModule).
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as express from 'express';
import helmet from 'helmet';
import { join } from 'path';
import { existsSync } from 'fs';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { writeFileSync } from 'fs';
import { AppLogger, getLogLevels } from './common/app-logger.service';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { ensureIndexes } from './common/ensure-indexes';
import { configureApp } from './common/configure-app';
import { getJwtSecret } from './auth/auth.service';

async function bootstrap() {
  const logger = new AppLogger('Bootstrap');
  const isProduction = process.env.NODE_ENV === 'production';
  // fail fast: refuses to start in production without JWT_SECRET
  getJwtSecret();
  if (!process.env.JWT_SECRET) {
    logger.warn('JWT_SECRET not set – using insecure development secret');
  }

  const logLevel = (process.env.LOG_LEVEL || 'INFO').toUpperCase();
  logger.log(`Log level: ${logLevel} → active NestJS levels: [${getLogLevels().join(', ')}]`);

  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(new AppLogger());

  // Ensure database indexes are created for optimal query performance
  const connection = app.get<Connection>(getConnectionToken());
  await ensureIndexes(connection);

  // Swagger UI: enabled by default in development, opt-in in production (ENABLE_SWAGGER=true)
  const swaggerEnabled = process.env.ENABLE_SWAGGER
    ? process.env.ENABLE_SWAGGER === 'true'
    : !isProduction;
  if (swaggerEnabled) {
    const config = new DocumentBuilder()
      .setTitle('Hivecards Manager API')
      .setDescription('Auto-generated API docs (MVP)')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api-docs', app, document);

    // write openapi json for consumers (development only)
    if (!isProduction) {
      try {
        writeFileSync('doc/openapi-generated.json', JSON.stringify(document, null, 2));
        logger.debug('Wrote OpenAPI document to doc/openapi-generated.json');
      } catch {
        logger.warn('Could not write OpenAPI document to disk (readonly?)');
      }
    }
  }

  // trust reverse proxy (nginx etc.) so scheme/IP forwarding works
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  // CORS: in production configure CORS_ORIGIN in .env (comma-separated)
  // In production the frontend is served from the same origin, so same-origin
  // requests need no CORS – but the env var handles cases where proxy changes the origin.
  const corsOriginEnv = process.env.CORS_ORIGIN;

  let corsOrigins: string | string[] | boolean;
  if (corsOriginEnv) {
    // Explicit list from env (works in all environments)
    corsOrigins = corsOriginEnv.split(',').map((o) => o.trim());
  } else if (!isProduction) {
    // Dev fallback: allow common Vite/preview ports
    corsOrigins = [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5175',
      'http://localhost:5176',
      'http://localhost:5177',
      'http://localhost:4173',
      'http://localhost:3000',
    ];
  } else {
    // Production with no explicit CORS_ORIGIN: same-origin only (no CORS header sent)
    corsOrigins = false;
  }

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    allowedHeaders: 'Authorization,Content-Type',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  });

  logger.debug(`CORS origin: ${corsOrigins === false ? 'same-origin only' : JSON.stringify(corsOrigins)}`);

  // Security headers. CSP is disabled for now: vue-i18n v9 compiles messages
  // with `new Function`, which a strict CSP would block (see roadmap).
  // HSTS is only sent when the app is served via HTTPS (COOKIE_SECURE=true).
  const servedViaHttps = process.env.COOKIE_SECURE === 'true';
  app.use(
    helmet({
      contentSecurityPolicy: false,
      hsts: servedViaHttps,
    }),
  );

  // global validation, DB error mapping, cookie parsing
  configureApp(app);

  // Serve frontend/dist as Express static middleware.
  // Runs BEFORE NestJS route handlers → assets are served correctly.
  const distPath = join(__dirname, '..', 'frontend', 'dist');
  const serveRoot = (process.env.SERVE_ROOT || '').replace(/\/+$/, ''); // e.g. '/hivecards-manager'

  if (existsSync(distPath)) {
    // Serve all static files under the subpath.
    // index.html is served without cache so browser always fetches the latest
    // build (fixes stale bundle after deployments). Hashed assets are immutable.
    app.use(serveRoot + '/', express.static(distPath, {
      setHeaders(res, filePath) {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        }
      },
    }));

    // SPA fallback: non-API GET requests without file extension → index.html
    app.use((req: any, res: any, next: any) => {
      const p: string = req.path;
      if (
        req.method !== 'GET' ||
        p.startsWith('/api') ||
        p.startsWith('/api-docs') ||
        /\.[a-zA-Z0-9]+$/.test(p)
      ) {
        return next();
      }
      res.sendFile(join(distPath, 'index.html'));
    });

    logger.log('Serving frontend from ' + distPath + ' at "' + (serveRoot || '/') + '"');
  } else {
    logger.warn('Frontend dist not found at ' + distPath + ' – run npm run build:frontend first');
  }

  const port = process.env.PORT || 3000;
  await app.listen(port);
  logger.log(`Server listening on http://localhost:${port}`);
}

bootstrap().catch((err) => {
  const fatalLogger = new AppLogger('Bootstrap');
  fatalLogger.fatal(`Application failed to start: ${err?.message ?? err}`);
  if (err?.stack) fatalLogger.debug(err.stack);
  process.exit(1);
});
