import { knowledgeByTopic } from '../prisma/knowledge/index.js';
import { buildSnapshot, checkCoverage, feedbackSections, hintReference } from '../src/interview/knowledge-reference.js';
import { evidenceFraction } from '../src/interview/score-evidence.js';

const items = Object.values(knowledgeByTopic).flat();

describe('Knowledge bank: key-point coverage', () => {
  it('covers every seeded topic at all three difficulties without duplicate questions', () => {
    const expected: Record<string, number> = {
      'Mảng và chuỗi': 30, 'Cấu trúc dữ liệu': 30, 'JavaScript và TypeScript': 30,
      'Cơ sở dữ liệu và SQL': 15, 'Mạng và Web (HTTP, REST)': 15, 'Git và quy trình phát triển': 15,
      'Đồ thị và cây': 10, 'Quy hoạch động': 10, 'Sắp xếp và tìm kiếm': 10, 'Toán và số học': 10,
      'Đệ quy và quay lui': 10, 'Tham lam và lịch trình': 10, 'Ma trận và mô phỏng': 10,
      'Backend và thiết kế API': 20, 'Frontend (HTML, CSS, React)': 20, 'OOP và design pattern': 20,
      'Kiểm thử, Docker và DevOps': 20, 'Bảo mật ứng dụng': 20, 'Thiết kế hệ thống': 20,
      'Hệ điều hành và mạng máy tính': 20, 'Phỏng vấn hành vi và kỹ năng mềm': 20,
      Python: 20, Java: 20, 'C# và .NET': 20, 'C++': 20,
    };
    expect(Object.keys(knowledgeByTopic).sort()).toEqual(Object.keys(expected).sort());
    for (const [topic, count] of Object.entries(expected)) {
      const list = knowledgeByTopic[topic]!;
      expect(list, topic).toHaveLength(count);
      expect(new Set(list.map((item) => item.question)).size).toBe(list.length);

      for (const difficulty of ['EASY', 'MEDIUM', 'HARD']) {
        expect(list.filter((item) => item.difficulty === difficulty).length, `${topic}: ${difficulty}`)
          .toBeGreaterThanOrEqual(count === 10 ? 3 : 5);
      }
    }
  });

  it('credits most key points when a candidate states the reference answer', () => {
    for (const item of items) {
      const snapshot = buildSnapshot(item);
      const { covered } = checkCoverage(snapshot, item.referenceAnswer);

      // A regression in the terms would silently under-grade good answers.
      expect(covered.length / snapshot.points.length, item.question).toBeGreaterThanOrEqual(0.5);
    }
  });

  it('credits nothing for an empty or off-topic answer', () => {
    for (const item of items) {
      const snapshot = buildSnapshot(item);

      expect(checkCoverage(snapshot, 'Em không biết.').covered, item.question).toEqual([]);
      expect(checkCoverage(snapshot, 'Hôm nay trời đẹp, em đi ăn phở.').covered, item.question).toEqual([]);
    }
  });

  it('ignores case and diacritics and matches symbol terms such as ===', () => {
    const equality = items.find((item) => item.question.startsWith('Khác biệt giữa == và ==='))!;
    const snapshot = buildSnapshot(equality);

    expect(checkCoverage(snapshot, 'EM NEN DUNG === VA TRANH ==, VI == EP KIEU NGAM').covered).toHaveLength(2);
    expect(feedbackSections(snapshot, 'em không biết')).toContain('Ý chính đã nêu (0/4)');
  });

  it('steers hints at the points still missing and says nothing without a reference', () => {
    const item = items.find((entry) => entry.question.startsWith('Làm thế nào để kiểm tra một chuỗi có phải là palindrome'))!;
    const snapshot = buildSnapshot(item);
    const hint = hintReference(snapshot, 'Em dùng hai con trỏ ở đầu và cuối.', 1, item.question);

    expect(hint).not.toContain('Dùng hai con trỏ');
    expect(hint).toContain('chuẩn hóa chữ hoa thường');
    expect(hintReference(null, '', 1, 'Closure là gì?')).toContain('Không có tài liệu tham chiếu');
  });

  it('coaches a hint by the kind of question and keeps coding words out of a discussion hint', () => {
    const compare = 'Khác biệt giữa == và === trong JavaScript là gì? Khi nào nên dùng từng loại?';
    const blank = hintReference(null, '', 1, compare);

    expect(blank).toContain('Đây là câu so sánh');
    expect(blank).toContain('Đây là câu hỏi chọn lựa');
    expect(blank).toContain('Câu hỏi gồm 2 phần');
    expect(blank).toContain('Ứng viên chưa viết gì');
    expect(blank).toContain('không phải câu lập trình');
    expect(hintReference(null, 'Em nghĩ khác nhau ở ép kiểu', 2, 'Tại sao cần dùng index trong CSDL?')).toContain('Đây là câu hỏi lý do');
    expect(hintReference(null, 'x', 3, 'Closure là gì?')).toContain('Gọi tên khái niệm');
  });
});

describe('Score evidence', () => {
  it('sets Correctness to the Test Case pass ratio whatever the model said', () => {
    expect(evidenceFraction('CORRECTNESS', 0.9, { testRatio: 1 / 3, coverageRatio: 1 })).toBeCloseTo(1 / 3);
    expect(evidenceFraction('CORRECTNESS', 0.2, { testRatio: 1, coverageRatio: null })).toBe(1);
  });

  it('keeps efficiency and quality at or below what the tests show, and never raises a lower score', () => {
    expect(evidenceFraction('EFFICIENCY', 0.9, { testRatio: 0.5, coverageRatio: null })).toBe(0.5);
    expect(evidenceFraction('CODE_QUALITY', 0.3, { testRatio: 0.5, coverageRatio: null })).toBe(0.3);
  });

  it('caps judgement criteria at the measured ratio plus slack', () => {
    expect(evidenceFraction('COMMUNICATION', 0.9, { testRatio: 1, coverageRatio: 0 })).toBeCloseTo(0.2);
    expect(evidenceFraction('PROBLEM_SOLVING', 0.9, { testRatio: 1, coverageRatio: 0 })).toBeCloseTo(0.7);
  });

  it('leaves scores alone when nothing was measured or the criterion is custom', () => {
    expect(evidenceFraction('CORRECTNESS', 0.8, { testRatio: null, coverageRatio: null })).toBe(0.8);
    expect(evidenceFraction('COMMUNICATION', 0.8, { testRatio: 0, coverageRatio: null })).toBe(0.8);
    expect(evidenceFraction('CUSTOM_CRITERION', 0.8, { testRatio: 0, coverageRatio: 0 })).toBe(0.8);
  });
});
