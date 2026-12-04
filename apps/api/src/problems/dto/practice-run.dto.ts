import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { LANGUAGE_KEYS, type Language } from '../../sandbox/code-runner.service.js';

export class PracticeRunDto {
  @IsIn(LANGUAGE_KEYS, { message: 'language: Ngôn ngữ không được hỗ trợ.' })
  language!: Language;

  @IsString({ message: 'sourceCode: Mã nguồn không hợp lệ.' })
  @IsNotEmpty({ message: 'sourceCode: Hãy nhập mã nguồn trước khi chạy.' })
  @MaxLength(100_000, { message: 'sourceCode: Mã nguồn tối đa 100.000 ký tự.' })
  sourceCode!: string;

  /** SAMPLE runs only the examples shown on the page; ALL also runs the hidden tests. */
  @IsIn(['SAMPLE', 'ALL'], { message: 'scope: Phạm vi chạy không hợp lệ.' })
  scope!: 'SAMPLE' | 'ALL';
}
