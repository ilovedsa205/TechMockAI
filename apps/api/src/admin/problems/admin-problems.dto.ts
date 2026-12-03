import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, Equals, IsBoolean, IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class ListAdminProblemsDto {
  @IsOptional() @Transform(trim) @IsString() @MaxLength(200) q?: string;
  @IsOptional() @IsUUID() topicId?: string;
  @IsOptional() @IsUUID() jobPositionId?: string;
  @IsOptional() @IsIn(['EASY', 'MEDIUM', 'HARD']) difficulty?: string;
  @IsOptional() @IsIn(['DRAFT', 'PUBLISHED', 'HIDDEN']) status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(10000) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 20;
}
export class ProblemFieldsDto {
  @Transform(trim) @IsString({ message: 'title: Tiêu đề không hợp lệ.' }) @Matches(/\S/, { message: 'title: Tiêu đề không được trống.' }) @MaxLength(200, { message: 'title: Tiêu đề tối đa 200 ký tự.' }) title!: string;
  @IsString({ message: 'description: Đề bài không hợp lệ.' }) @Matches(/\S/, { message: 'description: Đề bài không được trống.' }) @MaxLength(100000, { message: 'description: Đề bài tối đa 100000 ký tự.' }) description!: string;
  @IsOptional() @IsString({ message: 'constraints: Ràng buộc không hợp lệ.' }) @MaxLength(50000, { message: 'constraints: Ràng buộc tối đa 50000 ký tự.' }) constraints?: string;
  @IsIn(['EASY', 'MEDIUM', 'HARD'], { message: 'difficulty: Độ khó không hợp lệ.' }) difficulty!: string;
  @IsUUID('all', { message: 'topicId: Vui lòng chọn một chủ đề.' }) topicId!: string;
  @IsUUID('all', { message: 'jobPositionId: Vui lòng chọn một vị trí.' }) jobPositionId!: string;
  @IsIn(['DRAFT', 'PUBLISHED'], { message: 'status: Chỉ được lưu nháp hoặc công khai.' }) status!: string;
  @IsOptional() @IsBoolean() acknowledgeDuplicate?: boolean;
}
export class EditProblemDto extends ProblemFieldsDto {
  @IsISO8601({ strict: true }) expectedUpdatedAt!: string;
}
export class VersionDto {
  @IsISO8601({ strict: true }) expectedUpdatedAt!: string;
}
export class ConfirmProblemDto extends VersionDto {
  @Equals(true, { message: 'Vui lòng xác nhận thao tác với bài toán.' }) confirmed!: boolean;
}
export class ProblemStatusDto extends ConfirmProblemDto {
  @IsIn(['hide', 'restore']) action!: 'hide' | 'restore';
}
export class TestActiveDto extends ConfirmProblemDto {
  @IsBoolean() active!: boolean;
}
export class ReorderTestsDto extends VersionDto {
  @IsUUID('all', { each: true }) @ArrayMinSize(1) @ArrayMaxSize(1000) @ArrayUnique() testIds!: string[];
}
export class TestCaseDto extends VersionDto {
  @IsInt({ message: 'sequence: Thứ tự phải là số nguyên dương.' }) @Min(1, { message: 'sequence: Thứ tự phải là số nguyên dương.' }) @Max(2147483647, { message: 'sequence: Thứ tự quá lớn.' }) sequence!: number;
  @IsIn(['SAMPLE', 'HIDDEN'], { message: 'visibility: Loại phải là Mẫu hoặc Ẩn.' }) visibility!: string;
  @IsString({ message: 'inputData: Dữ liệu vào không hợp lệ.' }) @Matches(/\S/, { message: 'inputData: Dữ liệu vào không được trống.' }) @MaxLength(100000, { message: 'inputData: Dữ liệu vào tối đa 100000 ký tự.' }) inputData!: string;
  @IsString({ message: 'expectedOutput: Kết quả mong đợi không hợp lệ.' }) @Matches(/\S/, { message: 'expectedOutput: Kết quả mong đợi không được trống.' }) @MaxLength(100000, { message: 'expectedOutput: Kết quả mong đợi tối đa 100000 ký tự.' }) expectedOutput!: string;
  @IsInt({ message: 'timeLimitMs: Giới hạn thời gian phải là số nguyên dương.' }) @Min(1, { message: 'timeLimitMs: Giới hạn thời gian phải là số nguyên dương.' }) @Max(300000, { message: 'timeLimitMs: Giới hạn thời gian tối đa 300000 ms.' }) timeLimitMs!: number;
  @IsInt({ message: 'memoryLimitKb: Giới hạn bộ nhớ phải là số nguyên dương.' }) @Min(1, { message: 'memoryLimitKb: Giới hạn bộ nhớ phải là số nguyên dương.' }) @Max(2097152, { message: 'memoryLimitKb: Giới hạn bộ nhớ tối đa 2097152 KB.' }) memoryLimitKb!: number;
  @IsOptional() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? (value.trim() || null) : value) @IsString({ message: 'label: Nhãn không hợp lệ.' }) @MaxLength(200, { message: 'label: Nhãn tối đa 200 ký tự.' }) label?: string | null;
  @IsOptional() @IsBoolean() confirmExposure?: boolean;
}
