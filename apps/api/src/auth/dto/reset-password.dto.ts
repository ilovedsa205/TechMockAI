import { IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @IsString()
  @MinLength(20, { message: 'Liên kết đặt lại mật khẩu không hợp lệ.' })
  @MaxLength(100, { message: 'Liên kết đặt lại mật khẩu không hợp lệ.' })
  token!: string;

  @IsString()
  @MinLength(8, { message: 'Mật khẩu phải có ít nhất 8 ký tự.' })
  @MaxLength(128)
  @Matches(/[A-Za-z]/, { message: 'Mật khẩu phải chứa ít nhất một chữ cái.' })
  @Matches(/\d/, { message: 'Mật khẩu phải chứa ít nhất một chữ số.' })
  password!: string;

  @IsString()
  confirmPassword!: string;
}
