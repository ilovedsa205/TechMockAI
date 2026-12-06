import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  Equals,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];

export class ListDraftsDto {
  @IsOptional() @IsIn(['PENDING', 'READY', 'FAILED', 'APPROVED', 'REJECTED']) status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10000) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 20;
}

export class CreateDraftDto {
  @Transform(trim)
  @IsString({ message: 'requestKey: Mã yêu cầu không hợp lệ.' })
  @Matches(/\S/, { message: 'requestKey: Mã yêu cầu không được trống.' })
  @MaxLength(96, { message: 'requestKey: Mã yêu cầu tối đa 96 ký tự.' })
  requestKey!: string;

  @IsIn(['PROBLEM', 'TESTCASES'], { message: 'kind: Loại nội dung phải là đề bài hoặc Test Case.' })
  kind!: 'PROBLEM' | 'TESTCASES';

  @ValidateIf((dto: CreateDraftDto) => dto.kind === 'PROBLEM')
  @IsUUID('all', { message: 'topicId: Vui lòng chọn một chủ đề.' })
  topicId?: string;

  @ValidateIf((dto: CreateDraftDto) => dto.kind === 'PROBLEM')
  @IsUUID('all', { message: 'jobPositionId: Vui lòng chọn một vị trí.' })
  jobPositionId?: string;

  @ValidateIf((dto: CreateDraftDto) => dto.kind === 'PROBLEM')
  @IsIn(DIFFICULTIES, { message: 'difficulty: Độ khó không hợp lệ.' })
  difficulty?: string;

  @ValidateIf((dto: CreateDraftDto) => dto.kind === 'TESTCASES')
  @IsUUID('all', { message: 'problemId: Vui lòng chọn bài toán cần thêm Test Case.' })
  problemId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000, { message: 'constraints: Ràng buộc tối đa 5.000 ký tự.' })
  constraints?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000, { message: 'request: Yêu cầu tối đa 5.000 ký tự.' })
  request?: string;
}

export class ProblemEditDto {
  @Transform(trim)
  @IsString({ message: 'title: Tiêu đề không hợp lệ.' })
  @Matches(/\S/, { message: 'title: Tiêu đề không được trống.' })
  @MaxLength(200, { message: 'title: Tiêu đề tối đa 200 ký tự.' })
  title!: string;

  @IsString({ message: 'description: Đề bài không hợp lệ.' })
  @Matches(/\S/, { message: 'description: Đề bài không được trống.' })
  @MaxLength(100000, { message: 'description: Đề bài quá dài.' })
  description!: string;

  @IsOptional()
  @IsString()
  @MaxLength(50000, { message: 'constraints: Ràng buộc quá dài.' })
  constraints?: string;

  @IsIn(DIFFICULTIES, { message: 'difficulty: Độ khó không hợp lệ.' })
  difficulty!: string;
}

export class ApproveDraftDto {
  @Equals(true, { message: 'Vui lòng đánh dấu đã kiểm tra nội dung trước khi lưu.' })
  reviewed!: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => ProblemEditDto)
  problem?: ProblemEditDto;

  /** Rows are validated one by one in the service so each message can name its row. */
  @IsArray({ message: 'testCases: Danh sách Test Case không hợp lệ.' })
  @ArrayMaxSize(100, { message: 'testCases: Tối đa 100 Test Case.' })
  testCases!: unknown[];
}

export class RejectDraftDto {
  @Equals(true, { message: 'Vui lòng xác nhận từ chối bản nháp.' }) confirmed!: boolean;
}
