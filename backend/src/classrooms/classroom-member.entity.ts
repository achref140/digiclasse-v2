import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from '../users/user.entity';
import { Classroom } from './classroom.entity';

@Entity('classroom_members')
@Unique(['classroomId', 'studentId'])
export class ClassroomMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'classroom_id' })
  classroomId: string;

  @Column({ name: 'student_id' })
  studentId: string;

  @CreateDateColumn({ name: 'joined_at' })
  joinedAt: Date;

  @ManyToOne(() => Classroom, (c) => c.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'classroom_id' })
  classroom: Classroom;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student: User;
}
