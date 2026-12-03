import type { NextFunction, Request, Response, RequestHandler } from 'express';
import helmet from 'helmet';

/** Swagger UI ships inline scripts/styles and is excluded from the CSP. */
const CSP_EXCLUDED_PREFIX = '/api-docs';

/**
 * Security headers for the API and the bundled frontend.
 *
 * The CSP only allows resources from the app itself, plus Google Fonts
 * (Material Icons) and inline styles, which Quasar sets at runtime.
 * HSTS and `upgrade-insecure-requests` are only sent when the app is served
 * via HTTPS; otherwise they would break plain-HTTP setups in the LAN.
 */
export function securityHeaders(servedViaHttps: boolean): RequestHandler[] {
  const base = helmet({ contentSecurityPolicy: false, hsts: servedViaHttps });

  const csp = helmet.contentSecurityPolicy({
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"],
      formAction: ["'self'"],
      ...(servedViaHttps ? { upgradeInsecureRequests: [] } : {}),
    },
  });

  const cspUnlessSwagger: RequestHandler = (req: Request, res: Response, next: NextFunction) =>
    req.path.startsWith(CSP_EXCLUDED_PREFIX) ? next() : csp(req, res, next);

  return [base, cspUnlessSwagger];
}
