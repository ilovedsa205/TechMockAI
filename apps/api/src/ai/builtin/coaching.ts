import { formCoaching, outlineHint, questionParts } from '../../interview/question-form.js';

/** Lines "- text" that follow a header line, up to the first line that is not a bullet. */
export function bulletsAfter(text: string, header: string): string[] {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.startsWith(header));

  if (start < 0) return [];

  const items: string[] = [];

  for (const line of lines.slice(start + 1)) {
    if (!line.startsWith('- ')) break;

    items.push(line.slice(2).trim());
  }

  return items.filter((item) => !item.startsWith('('));
}

/** Every "Chưa nêu:" list of an EVALUATION reference, over all discussion questions. */
export function missingPoints(reference: string): string[] {
  return reference
    .split('\n')
    .flatMap((line, index, lines) => (line.startsWith('Chưa nêu:') ? bulletsAfter(lines.slice(index).join('\n'), 'Chưa nêu:') : []));
}

const words = (text: string, count: number) => text.split(/\s+/).slice(0, count).join(' ');
/** The first clause of a sentence: enough to point at the idea without stating all of it. */
const clause = (text: string) => text.split(/[,;:()]/)[0]?.trim() || words(text, 10);

const FALLBACK_HINT =
  'Thử một ví dụ nhỏ bằng tay trước, rồi nghĩ cấu trúc dữ liệu nào giúp tra cứu hoặc cập nhật nhanh. Sau đó kiểm tra các trường hợp biên: dữ liệu rỗng, một phần tử, giá trị lớn nhất.';

/**
 * A hint for a discussion question, steering to the points still missing and giving more away with each hint:
 * the first only names the area, the second names the idea, the third states it.
 */
export function discussionHint(missing: string[], hintNumber: number, question = '', draft = ''): string {
  const [first, second] = missing;

  if (!first) {
    return 'Bạn đã nêu đủ các ý chính của câu này. Hãy kiểm tra lại độ phức tạp, trường hợp biên và một ví dụ cụ thể để câu trả lời thuyết phục hơn.';
  }

  if (hintNumber <= 1) {
    // The first hint names no idea. With nothing written it is an outline; otherwise it says how this kind of question is answered.
    if (draft.trim() === '') {
      return outlineHint(question);
    }

    const parts = questionParts(question);
    const how = formCoaching(question)[0];

    return [
      `Bạn còn ${missing.length} ý chính chưa nêu.`,
      how ?? 'Đọc lại câu hỏi và thử nghĩ thêm một khía cạnh bạn chưa nói tới.',
      parts.length ? `Câu hỏi có ${parts.length} phần, hãy trả lời lần lượt từng phần.` : '',
    ]
      .filter(Boolean)
      .join(' ');
  }

  if (hintNumber === 2) {
    return `Hãy bổ sung ý liên quan đến: ${clause(first)}${second ? `. Sau đó còn một ý nữa về: ${clause(second)}` : ''}.`;
  }

  return `Ý quan trọng bạn chưa nêu: ${first}`;
}

/** A hint for a coding problem from the bank: the stored ladder in order, then its usual pitfalls one by one; the last one repeats after that. */
export function codingHint(stored: string[], pitfalls: string[], hintNumber: number): string {
  const extra = pitfalls[hintNumber - stored.length - 1];

  return hintNumber > stored.length && extra ? `Hãy tự kiểm tra lại: ${extra}` : (stored[Math.min(Math.max(hintNumber, 1), stored.length) - 1] ?? FALLBACK_HINT);
}

export interface Criterion {
  code: string;
  name: string;
  max: number;
}

/** Rubric lines as the report service writes them: "- CODE | name | description | điểm tối đa N". */
export function parseRubric(rubric: string): Criterion[] {
  return rubric.split('\n').flatMap((line) => {
    const [code, name, , maxText] = line.replace(/^-\s*/, '').split('|').map((part) => part.trim());
    const max = Number(maxText?.replace(/[^\d.]/g, ''));

    return code && name && Number.isFinite(max) && max > 0 ? [{ code, name, max }] : [];
  });
}

const percent = (value: number) => `${Math.round(value * 1000) / 10}%`.replace('.', ',');
const clamp = (value: number) => Math.min(1, Math.max(0, value));

export interface Measured {
  testRatio: number | null;
  coverageRatio: number | null;
  hintsUsed: number;
}

/** Fraction of the maximum for a criterion, derived only from what the server measured. The report keeps it consistent with that evidence. */
function fractionFor(code: string, { testRatio, coverageRatio, hintsUsed }: Measured): number {
  const known = [testRatio, coverageRatio].filter((value): value is number => value !== null);
  const average = known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : 0;

  switch (code) {
    case 'CORRECTNESS':
      return clamp(testRatio ?? coverageRatio ?? 0);
    case 'EFFICIENCY':
      return clamp((testRatio ?? coverageRatio ?? 0) * 0.85);
    case 'CODE_QUALITY':
      return clamp((testRatio ?? coverageRatio ?? 0) * 0.8);
    case 'PROBLEM_SOLVING':
      return clamp(average * 0.9 - hintsUsed * 0.05);
    case 'COMMUNICATION':
      return clamp((coverageRatio ?? testRatio ?? 0) * 0.95);
    default:
      return clamp(average * 0.85);
  }
}

/** The evaluation JSON the report service expects, written from measurements and the per-question coverage. No model is involved. */
export function builtinEvaluation(criteria: Criterion[], measured: Measured, reference: string): Record<string, unknown> {
  const { testRatio, coverageRatio, hintsUsed } = measured;
  const missing = missingPoints(reference).slice(0, 6);
  const unanswered = reference.includes('Ứng viên chưa trả lời câu này.');
  const basis = [
    testRatio === null ? '' : `Test Case đạt ${percent(testRatio)}`,
    coverageRatio === null ? '' : `ý chính đã nêu ${percent(coverageRatio)}`,
  ].filter(Boolean);
  const strengths = [
    testRatio !== null && testRatio >= 0.8 ? 'Mã vượt qua phần lớn Test Case.' : '',
    coverageRatio !== null && coverageRatio >= 0.6 ? 'Nêu đúng phần lớn ý chính của các câu thảo luận.' : '',
    hintsUsed === 0 ? 'Hoàn thành phiên mà không cần dùng gợi ý.' : '',
  ].filter(Boolean);
  const improvements = [
    testRatio !== null && testRatio < 1 ? `Mã chưa đạt hết Test Case (đạt ${percent(testRatio)}): kiểm tra các trường hợp biên như dữ liệu rỗng, một phần tử, giá trị lớn.` : '',
    unanswered ? 'Có câu thảo luận chưa được trả lời.' : '',
    missing.length ? `Các ý chính chưa nêu: ${missing.join('; ')}` : '',
    hintsUsed > 0 ? `Đã dùng ${hintsUsed} gợi ý; thử tự tìm hướng giải trước khi xin gợi ý.` : '',
  ].filter(Boolean);
  const recommendations = [
    ...missing.slice(0, 4).map((point) => `Ôn lại: ${point}`),
    testRatio !== null && testRatio < 1 ? 'Làm lại bài trong Ngân hàng bài toán, xem gợi ý và lời giải mẫu rồi so với cách làm của bạn.' : '',
    'Dùng trang Trợ lý để tra lại các khái niệm còn yếu.',
  ].filter(Boolean);

  return {
    criteria: criteria.map((criterion) => {
      const fraction = fractionFor(criterion.code, measured);

      return {
        code: criterion.code,
        score: Math.round(fraction * criterion.max * 1000) / 1000,
        comment: basis.length ? `Tính tự động từ số liệu đo được (${basis.join(', ')}).` : 'Chưa có số liệu đo được cho tiêu chí này.',
      };
    }),
    summary: `Báo cáo do bộ chấm tích hợp của TechMock tính từ số liệu đo được${basis.length ? ` (${basis.join(', ')})` : ''}, không có nhận xét của mô hình AI. Điểm mang tính tham khảo.`,
    strengths: strengths.join(' ') || 'Chưa có điểm mạnh nổi bật theo số liệu đo được.',
    improvements: improvements.join(' ') || 'Không phát hiện điểm cần cải thiện theo số liệu đo được.',
    recommendations: recommendations.join('\n'),
  };
}
