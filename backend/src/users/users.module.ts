import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChildrenController } from './children.controller';
import { ParentChild } from './parent-child.entity';
import { User } from './user.entity';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, ParentChild])],
  controllers: [ChildrenController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
