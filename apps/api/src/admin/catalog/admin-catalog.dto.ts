import { Transform } from 'class-transformer';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class CatalogQueryDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(150)
  q?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => value === 'true' ? true : value === 'false' ? false : value)
  @IsBoolean()
  isActive?: boolean;
}

export class PositionDto {
  @Transform(trim)
  @IsString({ message: 'Tên phải là chuỗi.' })
  @IsNotEmpty({ message: 'Tên không được để trống.' })
  @MaxLength(150, { message: 'Tên tối đa 150 ký tự.' })
  name!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  description?: string | null;

  @IsBoolean()
  isActive!: boolean;
}

export class TopicDto {
  @Transform(trim)
  @IsString({ message: 'Tên phải là chuỗi.' })
  @IsNotEmpty({ message: 'Tên không được để trống.' })
  @MaxLength(150, { message: 'Tên tối đa 150 ký tự.' })
  name!: string;

  @Transform(trim)
  @IsString({ message: 'Mô tả phải là chuỗi.' })
  @IsNotEmpty({ message: 'Chủ đề phải có mô tả.' })
  description!: string;

  @IsOptional()
  @IsString()
  sampleContent?: string | null;

  @IsOptional()
  @IsUUID()
  samplePositionId?: string | null;

  @IsBoolean()
  isPublicSample!: boolean;

  @IsBoolean()
  isActive!: boolean;
}

export class CatalogStatusDto {
  @IsBoolean()
  isActive!: boolean;
}
