import { analyzeCv } from '../src/ai/builtin/profiles.js';

describe('Built-in CV reading', () => {
  it('takes experience from the experience and project sections, not from the name line or other headings', () => {
    const text = [
      'Tran Van B - Backend Intern',
      'Kỹ năng: Python, Django, PostgreSQL',
      'Kinh nghiệm',
      'Thực tập sinh Backend tại Công ty XYZ: viết API Django, tối ưu truy vấn PostgreSQL.',
      'Dự án',
      'Website bán hàng: React và NestJS',
      'Học vấn',
      'Đại học Bách Khoa, 2022-2026.',
    ].join('\n');
    const result = analyzeCv(text) as { experience: { role: string; detail: string }[]; education: string[]; skills: string[]; interviewFocus: string[] };

    expect(result.experience).toEqual([
      { role: 'Thực tập sinh Backend tại Công ty XYZ', detail: 'viết API Django, tối ưu truy vấn PostgreSQL.' },
      { role: 'Website bán hàng', detail: 'React và NestJS' },
    ]);
    expect(result.education).toEqual(['Đại học Bách Khoa, 2022-2026.']);
    expect(result.skills).toEqual(expect.arrayContaining(['Python', 'Django', 'PostgreSQL']));
    // Two skills of one topic (Docker and Git) give one interview-focus line.
    expect(new Set(result.interviewFocus.map((item) => item.split(':')[0])).size).toBe(result.interviewFocus.length);
  });

  it('falls back to period and role lines when the CV has no experience heading', () => {
    const result = analyzeCv('Nguyen A\nSoftware Engineer 2022 - nay tại ABC\nXây dựng dịch vụ NestJS') as { experience: { role: string; detail: string }[] };

    expect(result.experience).toEqual([{ role: 'Software Engineer 2022 - nay tại ABC', detail: 'Xây dựng dịch vụ NestJS' }]);
  });
});
