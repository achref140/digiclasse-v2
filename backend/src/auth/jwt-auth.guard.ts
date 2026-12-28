import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { IS_PUBLIC_KEY } from '../common/decorators';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';

/** Guard global : toute route exige un token valide, sauf si marquée @Public(). */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (isPublic) return true;

    const req = ctx.switchToHttp().getRequest<Request & { user?: User }>();
    const [type, token] = req.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
    }
    try {
      const payload = await this.jwt.verifyAsync<{ sub?: string }>(token);
      if (typeof payload.sub !== 'string') throw new Error('invalid token');
      const user = await this.users.findById(payload.sub);
      if (!user) throw new Error('user not found');
      req.user = user;
      return true;
    } catch {
      throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
    }
  }
}
