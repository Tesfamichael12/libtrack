import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { prisma } from '@libtrack/database';
import type { JwtPayload, UserRole } from '@libtrack/contracts';
import type { RequestWithUser } from '../interfaces/authenticated-request';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const header = request.headers?.authorization;
    const rawHeader = Array.isArray(header) ? header[0] : header;

    if (!rawHeader || !rawHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }

    const token = rawHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException('Missing bearer token');
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      const user = await prisma.user.findUnique({ where: { id: payload.sub } });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('User account is inactive or not found');
      }

      request.user = {
        id: user.id,
        email: user.email,
        fullName: user.name,
        role: user.role as UserRole,
      };
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}
