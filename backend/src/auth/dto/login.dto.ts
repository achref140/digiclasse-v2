import { IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  /** Email (enseignant, parent) ou nom d'utilisateur (élève). */
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  identifier: string;

  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password: string;
}
