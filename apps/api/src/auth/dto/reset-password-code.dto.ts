import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordCodeDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'Email không đúng định dạng.' })
  @MaxLength(254)
  email!: string;

  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.replace(/\s/g, '') : value))
  @Matches(/^\d{6}$/, { message: 'Mã xác nhận gồm đúng 6 chữ số.' })
  code!: string;

  @IsString()
  @MinLength(8, { message: 'Mật khẩu phải có ít nhất 8 ký tự.' })
  @MaxLength(128)
  @Matches(/[A-Za-z]/, { message: 'Mật khẩu phải chứa ít nhất một chữ cái.' })
  @Matches(/\d/, { message: 'Mật khẩu phải chứa ít nhất một chữ số.' })
  password!: string;

  @IsString()
  confirmPassword!: string;
}
