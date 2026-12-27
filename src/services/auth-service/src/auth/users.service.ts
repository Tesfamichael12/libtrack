import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@libtrack/database';
import {
  USER_ROLES,
  type AuthenticatedUser,
  type UserProfile,
  type UserRole,
} from '@libtrack/contracts';
import { AuditService } from './audit.service';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { toUserProfile } from './user.mapper';

@Injectable()
export class UsersService {
  constructor(private readonly auditService: AuditService) {}

  async listUsers(): Promise<UserProfile[]> {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
    });
    return users.map(toUserProfile);
  }

  async getUser(id: string): Promise<UserProfile> {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return toUserProfile(user);
  }

  async updateUserRole(
    id: string,
    dto: UpdateUserRoleDto,
    actor: AuthenticatedUser,
  ): Promise<UserProfile> {
    if (dto.role === undefined && dto.isActive === undefined) {
      throw new BadRequestException('Provide at least one of role or isActive');
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    if (id === actor.id && dto.isActive === false) {
      throw new BadRequestException('Administrators cannot deactivate their own account');
    }
    if (id === actor.id && dto.role !== undefined && dto.role !== 'ADMIN') {
      throw new BadRequestException('Administrators cannot demote their own account');
    }

    const nextRole = (dto.role ?? existing.role) as UserRole;
    if (!(USER_ROLES as readonly string[]).includes(nextRole)) {
      throw new BadRequestException('Invalid role');
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        role: nextRole as any,
        isActive: dto.isActive ?? existing.isActive,
      },
    });

    await this.auditService.record({
      actorId: actor.id,
      action: 'user.role.updated',
      entityType: 'User',
      entityId: id,
      metadata: {
        before: { role: existing.role, isActive: existing.isActive },
        after: { role: updated.role, isActive: updated.isActive },
      },
    });

    return toUserProfile(updated);
  }
}
