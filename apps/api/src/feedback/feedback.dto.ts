import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

import { FEEDBACK_CONTENT_MAX, FEEDBACK_TYPES } from './feedback.constants.js';
import type { FeedbackType } from './feedback.constants.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateFeedbackDto {
  // Client-generated key for this form submission (idempotent sending).
  @IsUUID('all', { message: 'requestKey: Mã yêu cầu không hợp lệ.' })
  requestKey!: string;

  @IsIn(FEEDBACK_TYPES, { message: 'type: Vui lòng chọn loại phản hồi hợp lệ.' })
  type!: FeedbackType;

  @Transform(trim)
  @IsString({ message: 'content: Vui lòng nhập nội dung.' })
  @Matches(/\S/, { message: 'content: Nội dung không được để trống.' })
  @MaxLength(FEEDBACK_CONTENT_MAX, { message: `content: Nội dung tối đa ${FEEDBACK_CONTENT_MAX} ký tự.` })
  content!: string;

  @IsOptional()
  @IsUUID('all', { message: 'problemId: Mã bài toán không hợp lệ.' })
  problemId?: string;

  @IsOptional()
  @IsUUID('all', { message: 'questionId: Mã câu hỏi không hợp lệ.' })
  questionId?: string;
}

export class ListMyFeedbackDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize = 10;
}
