import { IsIn, IsOptional, IsUUID, Matches } from 'class-validator';

/** UC18 filters: inclusive creation-date range (Asia/Ho_Chi_Minh days), topic and difficulty. */
export class StatsQueryDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'from: Dùng định dạng YYYY-MM-DD.' })
  from?: string;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'to: Dùng định dạng YYYY-MM-DD.' })
  to?: string;

  @IsOptional()
  @IsUUID(undefined, { message: 'topicId: Chủ đề không hợp lệ.' })
  topicId?: string;

  @IsOptional()
  @IsIn(['EASY', 'MEDIUM', 'HARD'], { message: 'difficulty: Độ khó không hợp lệ.' })
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
}
