import * as express from 'express';
import * as request from 'supertest';
import { securityHeaders } from '../../common/security-headers';

function makeApp(servedViaHttps: boolean) {
  const app = express();
  app.use(...securityHeaders(servedViaHttps));
  app.use((_req: express.Request, res: express.Response) => {
    res.send('ok');
  });
  return app;
}

describe('securityHeaders', () => {
  it('sends a strict CSP for the app without eval', async () => {
    const res = await request(makeApp(false)).get('/');
    const csp = res.headers['content-security-policy'];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).not.toContain('upgrade-insecure-requests');
    expect(res.headers['strict-transport-security']).toBeUndefined();
  });

  it('adds HSTS and upgrade-insecure-requests when served via HTTPS', async () => {
    const res = await request(makeApp(true)).get('/');
    expect(res.headers['content-security-policy']).toContain('upgrade-insecure-requests');
    expect(res.headers['strict-transport-security']).toBeDefined();
  });

  it('skips the CSP for Swagger UI but keeps the other headers', async () => {
    const res = await request(makeApp(false)).get('/api-docs/');
    expect(res.headers['content-security-policy']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
