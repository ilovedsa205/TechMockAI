import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';

// Only these columns are editable; role, status and ownership are never accepted.
export class UpdateProfileDto {
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty({ message: 'Họ và tên không được để trống.' })
  @MaxLength(150)
  fullName?: string;

  // null or empty string clears the value.
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === '' ? null : typeof value === 'string' ? value.trim() : value,
  )
  @Matches(/^\+?[0-9 .()-]{6,20}$/, {
    message: 'Số điện thoại không hợp lệ.',
  })
  phone?: string | null;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (value === '' ? null : value))
  @IsUUID()
  desiredPositionId?: string | null;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === '' ? null : typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(2000)
  skills?: string | null;
}
