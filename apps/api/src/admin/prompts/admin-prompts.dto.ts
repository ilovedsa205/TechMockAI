import { Transform } from 'class-transformer';
import { Equals, IsBoolean, IsIn, IsObject, IsOptional, IsString, IsUUID, Matches, MaxLength, ValidateIf } from 'class-validator';

import { PROMPT_PURPOSES } from './prompt-variables.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

const MAX_CONTENT = 50000;

export class CreateTemplateDto {
  @Transform(trim)
  @IsString({ message: 'code: Mã mẫu không hợp lệ.' })
  @Matches(/^[A-Za-z0-9][A-Za-z0-9_.-]{0,59}$/, { message: 'code: Mã mẫu gồm chữ, số, dấu gạch ngang, gạch dưới hoặc dấu chấm, tối đa 60 ký tự.' })
  code!: string;

  @Transform(trim)
  @IsString({ message: 'name: Tên mẫu không hợp lệ.' })
  @Matches(/\S/, { message: 'name: Tên mẫu không được trống.' })
  @MaxLength(150, { message: 'name: Tên mẫu tối đa 150 ký tự.' })
  name!: string;

  @IsIn(PROMPT_PURPOSES, { message: 'purpose: Mục đích không hợp lệ.' })
  purpose!: string;

  // Optional first version, created in the same transaction as the template.
  @ValidateIf((dto: CreateTemplateDto) => dto.content !== undefined || dto.aiConfigurationId !== undefined)
  @IsString({ message: 'content: Nội dung prompt không hợp lệ.' })
  @MaxLength(MAX_CONTENT, { message: 'content: Nội dung prompt tối đa 50.000 ký tự.' })
  content?: string;

  @ValidateIf((dto: CreateTemplateDto) => dto.content !== undefined || dto.aiConfigurationId !== undefined)
  @IsUUID('all', { message: 'aiConfigurationId: Vui lòng chọn một cấu hình AI.' })
  aiConfigurationId?: string;
}

export class PublishVersionDto {
  @IsString({ message: 'content: Nội dung prompt không hợp lệ.' })
  @MaxLength(MAX_CONTENT, { message: 'content: Nội dung prompt tối đa 50.000 ký tự.' })
  content!: string;

  @IsUUID('all', { message: 'aiConfigurationId: Vui lòng chọn một cấu hình AI.' })
  aiConfigurationId!: string;
}

export class TemplateStatusDto {
  @IsBoolean() isActive!: boolean;

  @IsOptional()
  @Equals(true, { message: 'Vui lòng xác nhận thao tác.' })
  confirmed?: boolean;
}

export class PreviewDto {
  @IsIn(PROMPT_PURPOSES, { message: 'purpose: Mục đích không hợp lệ.' })
  purpose!: string;

  @IsString()
  @MaxLength(MAX_CONTENT)
  content!: string;
}

export class CreateConfigurationDto {
  @Transform(trim)
  @IsString({ message: 'providerName: Tên dịch vụ không hợp lệ.' })
  @Matches(/\S/, { message: 'providerName: Tên dịch vụ không được trống.' })
  @MaxLength(100, { message: 'providerName: Tên dịch vụ tối đa 100 ký tự.' })
  providerName!: string;

  @Transform(trim)
  @IsString({ message: 'modelName: Tên mô hình không hợp lệ.' })
  @Matches(/\S/, { message: 'modelName: Tên mô hình không được trống.' })
  @MaxLength(150, { message: 'modelName: Tên mô hình tối đa 150 ký tự.' })
  modelName!: string;

  @IsObject({ message: 'parameters: Tham số phải là một đối tượng JSON, ví dụ {"temperature": 0.4}.' })
  parameters!: Record<string, unknown>;
}

export class ConfigurationStatusDto {
  @IsBoolean() isActive!: boolean;
}
