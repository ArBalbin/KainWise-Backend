import {
  CanActivate, createParamDecorator, ExecutionContext, ForbiddenException,
  Injectable, SetMetadata, UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { Role } from './constants';

/** Shape of `req.user` after the JWT is verified. */
export interface AuthUser {
  id: number;
  email: string;
  role: Role;
  name: string;
}

export const IS_PUBLIC = 'isPublic';
export const ROLES_KEY = 'roles';

/** Route works without a token (token is still read if sent, e.g. admins see more). */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Restrict a route to specific roles. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** Inject the logged-in user. */
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser | undefined => ctx.switchToHttp().getRequest().user ?? undefined,
);

/** Client IP for the activity log. */
export const ClientIp = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): string | null => {
    const req = ctx.switchToHttp().getRequest();
    const fwd = req.headers['x-forwarded-for'];
    return (typeof fwd === 'string' ? fwd.split(',')[0].trim() : null) ?? req.ip ?? null;
  },
);

/** Global guard: every route needs a valid JWT unless marked @Public(). */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  private isPublic(ctx: ExecutionContext) {
    return this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()]);
  }

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (this.isPublic(ctx)) {
      const req = ctx.switchToHttp().getRequest();
      if (!req.headers.authorization) return true;
      try {
        await super.canActivate(ctx); // attach user if the token is valid
      } catch {
        /* ignore bad token on public routes */
      }
      return true;
    }
    return (await super.canActivate(ctx)) as boolean;
  }

  handleRequest<T>(err: unknown, user: T): T {
    if (err || !user) throw new UnauthorizedException('Invalid or missing token');
    return user;
  }
}

/** Global guard: enforces @Roles(...). */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!roles?.length) return true;
    const user: AuthUser | undefined = ctx.switchToHttp().getRequest().user;
    if (!user) throw new UnauthorizedException();
    if (!roles.includes(user.role)) throw new ForbiddenException(`Requires role: ${roles.join(' or ')}`);
    return true;
  }
}
