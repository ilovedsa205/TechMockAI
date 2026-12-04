import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  Equals,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const QUESTIONNAIRE_LEVELS = ['STUDENT', 'JUNIOR', 'MID', 'SENIOR'] as const;
export type QuestionnaireLevel = (typeof QUESTIONNAIRE_LEVELS)[number];

const trimText = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
const trimEach = ({ value }: { value: unknown }) =>
  Array.isArray(value) ? value.map((item: unknown) => (typeof item === 'string' ? item.trim() : item)) : value;

export class QuestionnaireAnswersDto {
  @IsIn(QUESTIONNAIRE_LEVELS, { message: 'Trình độ không hợp lệ.' })
  level!: QuestionnaireLevel;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 1 }, { message: 'Số năm kinh nghiệm phải là số.' })
  @Min(0, { message: 'Số năm kinh nghiệm không được âm.' })
  @Max(40, { message: 'Số năm kinh nghiệm tối đa là 40.' })
  yearsExperience!: number;

  @Transform(trimEach)
  @IsArray()
  @ArrayMaxSize(10, { message: 'Chỉ nhập tối đa 10 ngôn ngữ.' })
  @IsString({ each: true })
  @IsNotEmpty({ each: true, message: 'Tên ngôn ngữ không được để trống.' })
  @MaxLength(40, { each: true, message: 'Mỗi ngôn ngữ tối đa 40 ký tự.' })
  languages!: string[];

  @Transform(trimText)
  @IsString()
  @MaxLength(1000, { message: 'Điểm mạnh tối đa 1000 ký tự.' })
  strengths!: string;

  @Transform(trimText)
  @IsString()
  @MaxLength(1000, { message: 'Mục tiêu tối đa 1000 ký tự.' })
  goals!: string;

  @Type(() => Number)
  @IsInt({ message: 'Số giờ luyện tập mỗi tuần phải là số nguyên.' })
  @Min(1, { message: 'Số giờ luyện tập mỗi tuần tối thiểu là 1.' })
  @Max(80, { message: 'Số giờ luyện tập mỗi tuần tối đa là 80.' })
  weeklyHours!: number;
}

export class SubmitQuestionnaireDto {
  @IsIn(['v1'], { message: 'Phiên bản phiếu khảo sát không hợp lệ.' })
  questionnaireVersion!: 'v1';

  // Client-generated UUID: retrying the same request never stores a second submission or calls the AI again.
  @IsUUID()
  requestKey!: string;

  @Equals(true, { message: 'Bạn cần đồng ý cho hệ thống xử lý phiếu khảo sát.' })
  consent!: true;

  @ValidateNested()
  @Type(() => QuestionnaireAnswersDto)
  @IsObject()
  answers!: QuestionnaireAnswersDto;
}

export class ConfirmQuestionnaireDto {
  @IsObject()
  data!: Record<string, unknown>;
}
