import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

import { LANGUAGE_KEYS, type Language } from '../sandbox/code-runner.service.js';

export class CreateSessionDto {
  @IsUUID(undefined, { message: 'Chủ đề không hợp lệ.' })
  topicId!: string;

  @IsUUID(undefined, { message: 'Vị trí ứng tuyển không hợp lệ.' })
  positionId!: string;

  @IsIn(['EASY', 'MEDIUM', 'HARD'], { message: 'Độ khó phải là EASY, MEDIUM hoặc HARD.' })
  difficulty!: 'EASY' | 'MEDIUM' | 'HARD';

  @Type(() => Number)
  @IsInt({ message: 'Thời lượng phải là số nguyên (phút).' })
  @Min(10, { message: 'Thời lượng tối thiểu là 10 phút.' })
  @Max(120, { message: 'Thời lượng tối đa là 120 phút.' })
  durationMinutes!: number;

  // Optional personalisation from a CV the user has analysed and confirmed (UC08).
  @IsOptional()
  @IsUUID(undefined, { message: 'CV đã xác nhận không hợp lệ.' })
  resumeConfirmationId?: string;

  // Optional personalisation from a confirmed questionnaire; mutually exclusive with a CV (checked in the service).
  @IsOptional()
  @IsUUID(undefined, { message: 'Phiếu khảo sát đã xác nhận không hợp lệ.' })
  questionnaireConfirmationId?: string;
}

export class SubmitAnswerDto {
  @IsUUID()
  questionId!: string;

  // Client-generated key: retrying the same request never stores a second answer.
  @IsString()
  @IsNotEmpty()
  @MaxLength(96)
  requestKey!: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(10000)
  content?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100_000)
  sourceCode?: string;

  @IsOptional()
  @IsIn(LANGUAGE_KEYS)
  language?: Language;
}

export class SubmitSessionDto {
  // The coding draft currently in the editor; stored as the answer of the current coding question while time remains.
  @IsOptional()
  @IsString()
  @MaxLength(100_000)
  sourceCode?: string;

  // A draft always names its language: code is never dropped silently.
  @ValidateIf((dto: SubmitSessionDto) => dto.sourceCode !== undefined && dto.sourceCode.trim() !== '')
  @IsIn(LANGUAGE_KEYS, { message: 'Cần chọn ngôn ngữ hợp lệ khi nộp kèm mã nguồn.' })
  language?: Language;
}

export class RequestHintDto {
  @IsUUID()
  questionId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(96)
  requestKey!: string;

  // Whatever the candidate has written so far (text or code); optional.
  @IsOptional()
  @IsString()
  @MaxLength(100_000)
  draft?: string;
}

export class RunCodeDto {
  @IsUUID()
  questionId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(96)
  requestKey!: string;

  @IsIn(LANGUAGE_KEYS)
  language!: Language;

  @IsString()
  @IsNotEmpty({ message: 'Mã nguồn không được để trống.' })
  @MaxLength(100_000)
  sourceCode!: string;
}

export class RequestOptimizationDto {
  @IsUUID()
  answerId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(96)
  requestKey!: string;
}

export class ListSessionsDto {
  @IsOptional()
  @IsIn(['READY', 'ACTIVE', 'COMPLETED'])
  status?: 'READY' | 'ACTIVE' | 'COMPLETED';

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'from: Dùng định dạng YYYY-MM-DD.' })
  from?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'to: Dùng định dạng YYYY-MM-DD.' })
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize = 10;
}
