import { Transform } from 'class-transformer';
import {
  IsInt,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Identifiants d'un compte élève (pas d'email). */
export class PupilCredentialsDto {
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @Matches(/^[a-z0-9._-]{3,30}$/)
  username: string;

  @IsString()
  @MinLength(6)
  @MaxLength(72)
  password: string;
}

export class CreateChildDto extends PupilCredentialsDto {
  @IsInt()
  @Min(1)
  @Max(6)
  gradeLevel: number;
}

export class UpdateGradeDto {
  @IsInt()
  @Min(1)
  @Max(6)
  gradeLevel: number;
}
