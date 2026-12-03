import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { Request } from 'express';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';

// exported for testing to drive the rarely-hit branches (s falsy or long strings)
export const truncate = (s?: string, n = 16) => (s ? (s.length > n ? s.slice(0, n) + '...' : s) : '');

@Injectable()
export class JwtGuard implements CanActivate {
  private readonly logger = new Logger(JwtGuard.name);
  constructor(private readonly authService: AuthService, private reflector: Reflector) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req: Request = context.switchToHttp().getRequest();
    const auth = req.headers['authorization'];
    if (!auth) {
      this.logger.debug('Authorization header missing');
      throw new UnauthorizedException();
    }
    const parts = auth.split(' ');
    if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
      this.logger.warn(`Authorization header malformed: ${truncate(String(auth))}`);
      throw new UnauthorizedException();
    }
    const token = parts[1];
    // only access tokens are accepted here – refresh tokens are rejected by type
    const payload = this.authService.verifyToken(token, 'access');
    if (!payload) {
      this.logger.debug('Token verification failed');
      throw new UnauthorizedException();
    }
    const role = payload.role === 'admin' ? 'admin' : 'user';
    (req as any).user = { id: payload.sub, role };

    const requiredRoles = this.reflector.getAllAndOverride<Array<'user' | 'admin'>>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (requiredRoles?.length && !requiredRoles.includes(role)) {
      this.logger.warn(`Forbidden by role. required=${requiredRoles.join(',')} current=${role} user=${payload.sub}`);
      throw new ForbiddenException();
    }
    this.logger.debug(`Authenticated request for user=${payload.sub}`);
    return true;
  }
}
