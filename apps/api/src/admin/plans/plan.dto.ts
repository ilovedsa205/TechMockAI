import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateIf } from 'class-validator';

export class SavePlanDto {
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  code!: string;

  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  benefits!: string;

  // Decimal text prevents floating-point rounding of displayed prices.
  @Matches(/^\d{1,12}(\.\d{1,2})?$/, { message: 'Giá phải không âm, tối đa 12 chữ số phần nguyên và 2 chữ số thập phân.' })
  publishedPrice!: string;

  @Matches(/^[A-Z]{3}$/, { message: 'Đơn vị tiền gồm 3 chữ cái in hoa, ví dụ VND hoặc USD.' })
  currencyCode!: string;

  @ValidateIf((_object, value) => value !== null)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  sessionLimit!: number | null;

  @ValidateIf((_object, value) => value !== null)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  hintLimit!: number | null;

  @ValidateIf((_object, value) => value !== null)
  @IsInt()
  @Min(1)
  @Max(365000)
  durationDays!: number | null;

  @IsBoolean()
  isPublic!: boolean;

  @IsBoolean()
  isDefault!: boolean;

  @IsBoolean()
  isActive!: boolean;

  // Must be true when this plan takes the default flag away from another one.
  @IsOptional()
  @IsBoolean()
  confirmReplaceDefault?: boolean;
}
