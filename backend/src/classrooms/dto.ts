import { Transform } from 'class-transformer';
import { IsInt, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateClassroomDto {
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  @IsInt()
  @Min(1)
  @Max(6)
  gradeLevel: number;
}

export class JoinClassroomDto {
  @IsString()
  @MinLength(4)
  @MaxLength(12)
  code: string;
}
