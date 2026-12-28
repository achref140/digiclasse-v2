import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser, Roles } from '../common/decorators';
import { uuidPipe } from '../common/uuid';
import { CreateChildDto, UpdateGradeDto } from './dto';
import { Role, toPublicUser, User } from './user.entity';
import { UsersService } from './users.service';

/** Espace parent : gestion des comptes de ses enfants. */
@Controller('parent/children')
@Roles(Role.PARENT)
export class ChildrenController {
  constructor(private readonly users: UsersService) {}

  @Get()
  async list(@CurrentUser() parent: User) {
    return (await this.users.listChildren(parent.id)).map(toPublicUser);
  }

  @Post()
  async create(@CurrentUser() parent: User, @Body() dto: CreateChildDto) {
    return toPublicUser(await this.users.createChild(parent, dto));
  }

  @Patch(':childId')
  async setGrade(
    @CurrentUser() parent: User,
    @Param('childId', uuidPipe) childId: string,
    @Body() dto: UpdateGradeDto,
  ) {
    return toPublicUser(await this.users.setChildGrade(parent.id, childId, dto.gradeLevel));
  }
}
