import { JwtGuard, truncate } from '../../common/jwt.guard';
import { Reflector } from '@nestjs/core';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';

describe('JwtGuard (unit)', () => {
  let guard: JwtGuard;
  let verifyMock: jest.Mock;

  const makeCtx = (header?: string) => {
    const handler = () => undefined;
    class CtxClass {}
    return {
      switchToHttp: () => ({
        getRequest: () => ({ headers: { authorization: header } }),
      }),
      getHandler: () => handler,
      getClass: () => CtxClass,
    } as any;
  };

  beforeEach(() => {
    verifyMock = jest.fn();
    guard = new JwtGuard({ verifyToken: verifyMock } as any, new Reflector());
  });

  it('denies when header missing', async () => {
    await expect(guard.canActivate(makeCtx(undefined))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('denies when header malformed', async () => {
    await expect(guard.canActivate(makeCtx('BearerTokenOnly'))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('malformed header with long string triggers truncation', async () => {
    const long = 'Bearer ' + 'a'.repeat(20) + ' extra';
    const spy = jest.spyOn((guard as any).logger, 'warn');
    await expect(guard.canActivate(makeCtx(long))).rejects.toBeInstanceOf(UnauthorizedException);
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('...'));
  });

  it('denies non-bearer schemes', async () => {
    await expect(guard.canActivate(makeCtx('Basic abc'))).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('denies when token invalid', async () => {
    verifyMock.mockReturnValue(null);
    await expect(guard.canActivate(makeCtx('Bearer abc'))).rejects.toBeInstanceOf(UnauthorizedException);
    expect(verifyMock).toHaveBeenCalledWith('abc', 'access');
  });

  it('allows and attaches user when token valid', async () => {
    verifyMock.mockReturnValue({ sub: 'user123', role: 'user' });
    const req: any = { headers: { authorization: 'Bearer xyz' } };
    const handler = () => undefined;
    class CtxClass {}
    const ctx = {
      switchToHttp: () => ({ getRequest: () => req }),
      getHandler: () => handler,
      getClass: () => CtxClass,
    } as any;
    expect(await guard.canActivate(ctx)).toBe(true);
    expect(req.user).toEqual({ id: 'user123', role: 'user' });
  });

  it('denies when role requirement is not met', async () => {
    verifyMock.mockReturnValue({ sub: 'user123', role: 'user' });
    jest.spyOn((guard as any).reflector, 'getAllAndOverride').mockReturnValue(['admin']);
    const req: any = { headers: { authorization: 'Bearer xyz' } };
    const handler = () => undefined;
    class CtxClass {}
    const ctx = {
      switchToHttp: () => ({ getRequest: () => req }),
      getHandler: () => handler,
      getClass: () => CtxClass,
    } as any;
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows when role requirement is met', async () => {
    verifyMock.mockReturnValue({ sub: 'admin1', role: 'admin' });
    jest.spyOn((guard as any).reflector, 'getAllAndOverride').mockReturnValue(['admin']);
    const req: any = { headers: { authorization: 'Bearer xyz' } };
    const handler = () => undefined;
    class CtxClass {}
    const ctx = {
      switchToHttp: () => ({ getRequest: () => req }),
      getHandler: () => handler,
      getClass: () => CtxClass,
    } as any;
    expect(await guard.canActivate(ctx)).toBe(true);
    expect(req.user).toEqual({ id: 'admin1', role: 'admin' });
  });

  it('truncate utility handles empty and long strings', () => {
    expect(truncate(undefined)).toBe('');
    expect(truncate('short')).toBe('short');
    expect(truncate('a'.repeat(30), 10)).toBe('a'.repeat(10) + '...');
  });
});