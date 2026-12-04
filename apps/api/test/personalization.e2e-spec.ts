import { personalizeQuestion } from '../src/interview/personalization.js';

const QUESTION = 'Bảng băm (hash map) hoạt động thế nào?';

describe('Personalising a curated question from the confirmed profile', () => {
  it('keeps the question word for word and appends an example prompt built from the candidate skills', () => {
    const out = personalizeQuestion(QUESTION, { skills: ['Java', 'React', 'Redis'], role: 'Thực tập sinh' }, 'Cấu trúc dữ liệu');

    expect(out.startsWith(QUESTION)).toBe(true);
    expect(out).toContain('Java, React');
  });

  it('prefers a skill that the topic or question mentions', () => {
    const out = personalizeQuestion(QUESTION, { skills: ['Java', 'React', 'Redis'], role: null }, 'Cấu trúc dữ liệu: dùng Redis làm cache với hash map');

    expect(out).toContain('Redis');
    expect(out).not.toContain('Java');
  });

  it('falls back to the role, and leaves the question untouched without any profile fact', () => {
    expect(personalizeQuestion(QUESTION, { skills: [], role: 'Thực tập sinh Full-stack' }, 'x')).toContain('Thực tập sinh Full-stack');
    expect(personalizeQuestion(QUESTION, { skills: [], role: null }, 'x')).toBe(QUESTION);
  });
});
