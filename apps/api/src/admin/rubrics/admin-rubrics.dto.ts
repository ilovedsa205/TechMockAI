import { Transform } from 'class-transformer';
import { ArrayMaxSize, Equals, IsArray, IsBoolean, IsString, Matches, MaxLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateRubricDto {
  @Transform(trim)
  @IsString({ message: 'code: Mã rubric không hợp lệ.' })
  @Matches(/^[A-Za-z0-9][A-Za-z0-9_.-]{0,59}$/, { message: 'code: Mã rubric gồm chữ, số, dấu gạch ngang, gạch dưới hoặc dấu chấm, tối đa 60 ký tự.' })
  code!: string;

  @Transform(trim)
  @IsString({ message: 'name: Tên rubric không hợp lệ.' })
  @Matches(/\S/, { message: 'name: Tên rubric không được trống.' })
  @MaxLength(150, { message: 'name: Tên rubric tối đa 150 ký tự.' })
  name!: string;
}

/** Rows are validated one by one in the service so each message can name its row. */
export class SaveCriteriaDto {
  @IsArray({ message: 'criteria: Danh sách tiêu chí không hợp lệ.' })
  @ArrayMaxSize(50, { message: 'criteria: Tối đa 50 tiêu chí.' })
  criteria!: unknown[];
}

export class ConfirmRubricDto {
  @Equals(true, { message: 'Vui lòng xác nhận thao tác.' }) confirmed!: boolean;
}

export class RubricStatusDto {
  @IsBoolean() isActive!: boolean;
}
