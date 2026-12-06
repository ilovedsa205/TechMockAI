import { IsString, MaxLength, MinLength, Matches } from 'class-validator';

export class GoogleDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4096)
  code!: string;

  @IsString()
  @Matches(/^[A-Za-z0-9_-]{43}$/)
  codeVerifier!: string;

  @IsString()
  @Matches(/^[A-Za-z0-9_-]{43}$/)
  nonce!: string;
}
