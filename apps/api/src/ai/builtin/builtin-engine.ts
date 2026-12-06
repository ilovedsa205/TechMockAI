import { Injectable } from '@nestjs/common';

import { AiError, type PromptPurpose } from '../ai.error.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { bulletsAfter, builtinEvaluation, codingHint, discussionHint, parseRubric } from './coaching.js';
import { analyzeCv, analyzeQuestionnaire } from './profiles.js';

const UNSUPPORTED = 'Chức năng này cần một mô hình AI ngoài (Claude hoặc tương đương). Bộ tích hợp của TechMock không tự viết được nội dung mới.';

/** The statement the interview shows for a bank problem starts with "Bài toán: <title>". */
function problemTitle(question: string): string | null {
  return /^Bài toán: (.+)$/m.exec(question)?.[1]?.trim() ?? null;
}

const number = (value: string | undefined) => {
  const parsed = Number(value);

  return value !== undefined && value !== '' && Number.isFinite(parsed) ? parsed : null;
};

/** Loops nested inside other loops, judged by indentation: the usual first thing to look at for a slow solution. */
function hasNestedLoops(code: string): boolean {
  const open: number[] = [];

  for (const line of code.split('\n')) {
    const match = /^(\s*)(for|while)\b/.exec(line);
    const indent = line.length - line.trimStart().length;

    while (open.length && line.trim() && indent <= (open.at(-1) ?? 0) && !match) open.pop();

    if (match) {
      while (open.length && indent <= (open.at(-1) ?? 0)) open.pop();

      if (open.length) return true;

      open.push(indent);
    }
  }

  return false;
}

/**
 * The "AI" that runs inside the project when no external model is configured. Every output is computed from data the
 * system already holds (key points, test results, stored hints and solutions) or from keyword rules; nothing is learned
 * or generated, so what it cannot do (writing new content) it refuses instead of inventing.
 */
@Injectable()
export class BuiltinEngine {
  constructor(private readonly prisma: PrismaService) {}

  async answer(purpose: PromptPurpose, vars: Record<string, string>): Promise<string> {
    switch (purpose) {
      case 'INTERVIEW': {
        const question = /Câu hỏi chuẩn: (.+)/.exec(vars['reference'] ?? '')?.[1]?.trim();

        if (!question) throw new AiError('AI_NOT_CONFIGURED', 'Không có câu hỏi trong ngân hàng cho lựa chọn này.');

        return question;
      }
      case 'FEEDBACK':
        return 'Đã ghi nhận câu trả lời. Chưa có đáp án tham chiếu để đối chiếu cho câu hỏi này.';
      case 'HINT':
        return this.hint(vars);
      case 'EVALUATION':
        return JSON.stringify(
          builtinEvaluation(
            parseRubric(vars['rubric'] ?? ''),
            { testRatio: number(vars['testRatio']), coverageRatio: number(vars['coverageRatio']), hintsUsed: number(vars['hintsUsed']) ?? 0 },
            vars['reference'] ?? '',
          ),
        );
      case 'REFACTOR':
        return this.refactor(vars);
      case 'CV':
        return JSON.stringify(analyzeCv(vars['cv'] ?? ''));
      case 'QUESTIONNAIRE_ANALYSIS':
        return JSON.stringify(analyzeQuestionnaire(vars['answers'] ?? '{}'));
      default:
        throw new AiError('AI_NOT_CONFIGURED', UNSUPPORTED);
    }
  }

  private async hint(vars: Record<string, string>): Promise<string> {
    const hintNumber = number(vars['hintNumber']) ?? 1;
    const title = problemTitle(vars['question'] ?? '');

    if (title) {
      const problem = await this.prisma.codingProblem.findFirst({ where: { title }, select: { hints: true, pitfalls: true } });

      return codingHint(problem?.hints ?? [], problem?.pitfalls ?? [], hintNumber);
    }

    return discussionHint(bulletsAfter(vars['reference'] ?? '', 'Ý chính ứng viên chưa nêu'), hintNumber, vars['question'] ?? '', vars['answer'] ?? '');
  }

  /** The verified sample solution of the same problem and language, with the idea behind it and what stands out in the candidate's code. */
  private async refactor(vars: Record<string, string>): Promise<string> {
    const title = problemTitle(vars['question'] ?? '');
    const language = (vars['language'] ?? '').toLowerCase();
    const problem = title ? await this.prisma.codingProblem.findFirst({ where: { title }, select: { approach: true, solutions: { select: { language: true, sourceCode: true } } } }) : null;
    const solution = problem?.solutions.find((item) => item.language.toLowerCase() === language);

    if (!title || !problem || !solution) {
      throw new AiError('AI_NOT_CONFIGURED', 'Bộ tích hợp chỉ đề xuất được cho bài trong ngân hàng và ngôn ngữ đã có lời giải mẫu.');
    }

    const notes = [
      hasNestedLoops(vars['code'] ?? '') ? 'Mã của bạn có vòng lặp lồng nhau, thường dẫn tới độ phức tạp O(n²); hãy xem lời giải mẫu có tránh được không.' : '',
      problem.approach ? `Ý tưởng của lời giải mẫu: ${problem.approach}` : '',
    ].filter(Boolean);

    return JSON.stringify({
      explanation: [`Đây là lời giải mẫu đã được kiểm chứng của bài "${title}" (${language}). Bộ tích hợp không tự viết lại mã của bạn; hãy so sánh từng bước với mã của mình.`, ...notes].join('\n'),
      suggestedSourceCode: solution.sourceCode,
    });
  }
}
