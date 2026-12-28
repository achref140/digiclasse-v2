import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { JitsiService } from './jitsi.service';
import { StudentLiveController, TeacherLiveController } from './live.controllers';
import { LiveSession } from './live-session.entity';
import { LiveService } from './live.service';

@Module({
  imports: [TypeOrmModule.forFeature([LiveSession]), UsersModule, JwtModule.register({})],
  controllers: [TeacherLiveController, StudentLiveController],
  providers: [LiveService, JitsiService],
})
export class LiveModule {}
