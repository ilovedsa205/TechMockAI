/** Purposes accepted by the DB CHECK on prompt_template.muc_dich. */
export const PROMPT_PURPOSES = [
  'INTERVIEW',
  'HINT',
  'FEEDBACK',
  'EVALUATION',
  'REFACTOR',
  'CONTENT',
  'CV',
  'QUESTIONNAIRE_ANALYSIS',
  'ASSISTANT',
  'GRADING',
] as const;

export type PromptPurposeName = (typeof PROMPT_PURPOSES)[number];

/** Purposes that existing features cannot run without: their last active template cannot be deactivated. */
export const REQUIRED_PURPOSES: readonly PromptPurposeName[] = ['INTERVIEW', 'HINT', 'FEEDBACK', 'EVALUATION', 'REFACTOR'];

export const PURPOSE_LABELS: Record<PromptPurposeName, string> = {
  INTERVIEW: 'Đóng vai người phỏng vấn',
  HINT: 'Gợi ý',
  FEEDBACK: 'Phản hồi câu trả lời',
  EVALUATION: 'Đánh giá phiên phỏng vấn',
  REFACTOR: 'Đề xuất tối ưu mã',
  CONTENT: 'Sinh nội dung bài toán',
  CV: 'Phân tích CV',
  QUESTIONNAIRE_ANALYSIS: 'Phân tích bảng khảo sát',
  ASSISTANT: 'Trợ lý hỏi đáp về hệ thống',
  GRADING: 'Chấm câu trả lời theo ý',
};

/** Variables each purpose may reference. The interview core fills exactly these names. */
export const PURPOSE_VARIABLES: Record<PromptPurposeName, readonly string[]> = {
  INTERVIEW: ['position', 'topic', 'difficulty', 'cv', 'history', 'questionNumber', 'totalQuestions', 'reference'],
  FEEDBACK: ['position', 'topic', 'question', 'answer', 'history', 'testSummary', 'reference'],
  HINT: ['position', 'topic', 'question', 'history', 'hintNumber', 'answer', 'reference'],
  EVALUATION: ['position', 'topic', 'difficulty', 'transcript', 'testSummary', 'rubric', 'hintsUsed', 'reference'],
  REFACTOR: ['question', 'code', 'language', 'testSummary'],
  CONTENT: ['kind', 'topic', 'position', 'difficulty', 'constraints', 'request', 'problem'],
  CV: ['cv'],
  QUESTIONNAIRE_ANALYSIS: ['answers'],
  ASSISTANT: ['project', 'question'],
  GRADING: ['topic', 'question', 'answer', 'ideas', 'reference'],
};

/** Content that looks like a credential must never be stored in a prompt or an AI configuration. */
export const SECRET_PATTERN = new RegExp(
  [
    'sk-[A-Za-z0-9_-]{16,}', // OpenAI / Anthropic style keys
    'api[_-]?key',
    'authorization:\\s*bearer',
    'AKIA[0-9A-Z]{16}', // AWS access key id
    'gh[pousr]_[A-Za-z0-9]{20,}', // GitHub tokens
    'xox[abprs]-[A-Za-z0-9-]{10,}', // Slack tokens
    '-----BEGIN [A-Z ]*PRIVATE KEY-----',
    'eyJ[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}\\.[A-Za-z0-9_-]{10,}', // JWT
    '(?:secret|password|passwd|token)["\']?\\s*[:=]\\s*["\']?[^\\s"\']{8,}',
  ].join('|'),
  'i',
);

const SAMPLE_VALUES: Record<string, string> = {
  position: 'Backend Developer',
  topic: 'Cấu trúc dữ liệu và giải thuật',
  difficulty: 'MEDIUM',
  cv: 'Nguyễn Văn A. 2 năm kinh nghiệm Node.js, PostgreSQL, Docker.',
  history: 'Người phỏng vấn: Bạn hãy giới thiệu ngắn về dự án gần nhất.\nỨng viên: Em làm API quản lý đơn hàng bằng NestJS.',
  questionNumber: '2',
  totalQuestions: '5',
  question: 'Cho mảng số nguyên, tìm hai số có tổng bằng target.',
  answer: 'Em dùng bảng băm để lưu các số đã duyệt, độ phức tạp O(n).',
  testSummary: 'Đạt 8/10 Test Case, 2 Test Case ẩn sai ở mảng rỗng.',
  hintNumber: '1',
  transcript: 'Người phỏng vấn: Hãy giải thích độ phức tạp.\nỨng viên: O(n) về thời gian, O(n) về bộ nhớ.',
  rubric: 'correctness (40%), complexity (20%), code_quality (20%), communication (20%)',
  hintsUsed: '1',
  reference: 'Ý chính: hash map tra cứu trung bình O(1); xử lý va chạm bằng chaining hoặc open addressing.\nĐáp án tham chiếu: ...',
  code: 'function twoSum(nums, target) {\n  for (let i = 0; i < nums.length; i++) {}\n}',
  language: 'JavaScript',
  kind: 'PROBLEM',
  constraints: '1 <= n <= 100000',
  request: 'Một bài về bảng băm cho người mới.',
  problem: 'Tiêu đề: Two Sum\nĐề bài: Tìm hai số có tổng bằng target.',
  answers: 'Câu 1: Tôi muốn học thuật toán. Câu 2: Tôi có 2 giờ mỗi ngày.',
  ideas: 'C1. Dùng bảng băm để tra cứu trung bình O(1)\nC2. Xử lý va chạm bằng chaining hoặc open addressing\nE1. Có thể sắp xếp rồi dùng hai con trỏ nếu không được dùng thêm bộ nhớ',
  project: '## Gói dịch vụ\nGói Miễn phí: 5 lượt phỏng vấn và 3 lượt gợi ý.',
};

// Candidate-controlled variables are fenced like AiService does, so the preview matches what the model receives.
const UNTRUSTED: Record<string, true> = { answer: true, code: true, cv: true, history: true, question: true };

const PLACEHOLDER = /\{\{([^{}]*)\}\}/g;

export function isPromptPurpose(value: string): value is PromptPurposeName {
  return (PROMPT_PURPOSES as readonly string[]).includes(value);
}

/** Vietnamese problems found in a template body; empty means it can be published. */
export function checkPromptContent(purpose: PromptPurposeName, content: string): string[] {
  const problems: string[] = [];

  if (!content.trim()) {
    return ['content: Nội dung prompt không được trống.'];
  }

  const allowed = PURPOSE_VARIABLES[purpose];
  const seen = new Set<string>();

  for (const match of content.matchAll(PLACEHOLDER)) {
    const raw = match[1] ?? '';

    if (seen.has(raw)) {
      continue;
    }

    seen.add(raw);

    if (raw !== raw.trim() || !/^\w+$/.test(raw)) {
      problems.push(`content: Biến {{${raw}}} sai cú pháp. Viết liền, ví dụ {{${allowed[0]}}}.`);
    } else if (!allowed.includes(raw)) {
      problems.push(`content: Biến {{${raw}}} không được phép cho mục đích ${purpose}. Biến hợp lệ: ${allowed.join(', ')}.`);
    }
  }

  if (SECRET_PATTERN.test(content)) {
    problems.push('content: Nội dung có dạng khóa bí mật (khóa API hoặc tiêu đề Authorization). Hãy xóa trước khi phát hành.');
  }

  return problems;
}

export function renderPrompt(content: string, purpose: PromptPurposeName): { rendered: string; variables: string[] } {
  const allowed = PURPOSE_VARIABLES[purpose];
  const used = new Set<string>();
  const rendered = content.replace(/\{\{(\w+)\}\}/g, (_match, name: string) => {
    if (!allowed.includes(name)) {
      return `{{${name}}}`;
    }

    used.add(name);
    const value = SAMPLE_VALUES[name] ?? '';

    return UNTRUSTED[name] && value ? `<<<DU_LIEU\n${value}\nDU_LIEU>>>` : value;
  });

  return { rendered, variables: [...used] };
}
