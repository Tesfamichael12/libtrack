import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import type { AuthenticatedUser, UserProfile } from '@libtrack/contracts';
import { CurrentUser } from './decorators/current-user.decorator';
import { Roles } from './decorators/roles.decorator';
import { UpdateUserRoleDto } from './dto/update-user-role.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';
import { UsersService } from './users.service';

@Controller('api/users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles('ADMIN')
  listUsers(): Promise<UserProfile[]> {
    return this.usersService.listUsers();
  }

  @Get(':id/summary')
  @Roles('LIBRARIAN', 'ADMIN')
  async getUserSummary(
    @Param('id') id: string,
  ): Promise<Pick<UserProfile, 'id' | 'name' | 'email' | 'role' | 'isActive'>> {
    const user = await this.usersService.getUser(id);
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    };
  }

  @Get(':id')
  @Roles('ADMIN')
  getUser(@Param('id') id: string): Promise<UserProfile> {
    return this.usersService.getUser(id);
  }

  @Patch(':id/role')
  @Roles('ADMIN')
  updateUserRole(
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
    @CurrentUser() actor: AuthenticatedUser,
  ): Promise<UserProfile> {
    return this.usersService.updateUserRole(id, dto, actor);
  }
}
