import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class AskAssistantDto {
  @IsString({ message: 'question: Câu hỏi không hợp lệ.' })
  @IsNotEmpty({ message: 'question: Hãy nhập câu hỏi.' })
  @MaxLength(500, { message: 'question: Câu hỏi tối đa 500 ký tự.' })
  question!: string;
}
