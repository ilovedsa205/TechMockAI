import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

import { FEEDBACK_CONTENT_MAX, FEEDBACK_STATUSES, FEEDBACK_TYPES } from '../../feedback/feedback.constants.js';
import type { FeedbackStatus } from '../../feedback/feedback.constants.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class ListAdminFeedbackDto {
  @IsOptional() @IsIn(FEEDBACK_TYPES) type?: string;
  @IsOptional() @IsIn(FEEDBACK_STATUSES) status?: string;
  @IsOptional() @Matches(DAY, { message: 'from: Từ ngày không hợp lệ. Dùng định dạng YYYY-MM-DD.' }) from?: string;
  @IsOptional() @Matches(DAY, { message: 'to: Đến ngày không hợp lệ. Dùng định dạng YYYY-MM-DD.' }) to?: string;
  @IsOptional() @Transform(trim) @IsString() @MaxLength(200) q?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10000) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 20;
}

export class HandleFeedbackDto {
  @IsIn(FEEDBACK_STATUSES, { message: 'status: Trạng thái mới không hợp lệ.' })
  status!: FeedbackStatus;

  /** Revision the admin saw when opening the form; a different stored revision means someone else updated the row. */
  @Type(() => Number)
  @IsInt({ message: 'expectedRevision: Số phiên bản không hợp lệ.' })
  @Min(1)
  expectedRevision!: number;

  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'resolutionResult: Nội dung xử lý phải là văn bản.' })
  @MaxLength(FEEDBACK_CONTENT_MAX, { message: `resolutionResult: Nội dung xử lý tối đa ${FEEDBACK_CONTENT_MAX} ký tự.` })
  resolutionResult?: string;
}
