import { normalize } from '../../interview/knowledge-reference.js';

/** Canonical skill names and the spellings that count as mentioning them (matched as whole words, without diacritics). */
const SKILLS: Record<string, string[]> = {
  JavaScript: ['javascript', 'js', 'ecmascript'],
  TypeScript: ['typescript', 'ts'],
  Python: ['python'],
  Java: ['java'],
  'Node.js': ['node js', 'nodejs', 'node'],
  NestJS: ['nestjs', 'nest js'],
  Express: ['express', 'expressjs'],
  React: ['react', 'reactjs', 'react js'],
  'Next.js': ['next js', 'nextjs'],
  'Vue.js': ['vue', 'vuejs', 'vue js'],
  Angular: ['angular'],
  HTML: ['html', 'html5'],
  CSS: ['css', 'css3', 'scss', 'sass'],
  Tailwind: ['tailwind', 'tailwindcss'],
  SQL: ['sql'],
  PostgreSQL: ['postgresql', 'postgres'],
  MySQL: ['mysql', 'mariadb'],
  MongoDB: ['mongodb', 'mongo'],
  Redis: ['redis'],
  Prisma: ['prisma'],
  TypeORM: ['typeorm'],
  GraphQL: ['graphql'],
  REST: ['rest', 'restful', 'rest api'],
  gRPC: ['grpc'],
  Docker: ['docker', 'docker compose'],
  Kubernetes: ['kubernetes', 'k8s'],
  Git: ['git', 'github', 'gitlab', 'bitbucket'],
  'CI/CD': ['ci cd', 'cicd', 'jenkins', 'github actions', 'gitlab ci'],
  Linux: ['linux', 'ubuntu', 'bash'],
  AWS: ['aws', 'amazon web services'],
  Azure: ['azure'],
  'Google Cloud': ['gcp', 'google cloud'],
  Kafka: ['kafka'],
  RabbitMQ: ['rabbitmq'],
  Elasticsearch: ['elasticsearch', 'elastic search'],
  Jest: ['jest', 'vitest', 'mocha'],
  'Spring Boot': ['spring', 'spring boot'],
  Django: ['django'],
  Flask: ['flask'],
  FastAPI: ['fastapi'],
  Laravel: ['laravel'],
  PHP: ['php'],
  Go: ['golang'],
  Rust: ['rust'],
  Kotlin: ['kotlin'],
  Swift: ['swift'],
  Ruby: ['ruby', 'rails'],
};

/** Languages whose names carry symbols that normalisation would strip. */
const SYMBOL_SKILLS: [name: string, pattern: RegExp][] = [
  ['C++', /(^|[^a-z0-9])c\+\+/i],
  ['C#', /(^|[^a-z0-9])c#/i],
  ['.NET', /(^|[^a-z0-9])\.net(?![a-z0-9])/i],
];

/** What an interviewer would probe for a skill; shown as interview focus. */
const FOCUS: Record<string, string> = {
  JavaScript: 'JavaScript và TypeScript: event loop, bất đồng bộ, closure, hệ thống kiểu',
  TypeScript: 'JavaScript và TypeScript: event loop, bất đồng bộ, closure, hệ thống kiểu',
  'Node.js': 'JavaScript và TypeScript: event loop và xử lý bất đồng bộ trong Node.js',
  SQL: 'Cơ sở dữ liệu và SQL: chỉ mục, giao dịch, JOIN, tối ưu truy vấn',
  PostgreSQL: 'Cơ sở dữ liệu và SQL: chỉ mục, giao dịch, JOIN, tối ưu truy vấn',
  MySQL: 'Cơ sở dữ liệu và SQL: chỉ mục, giao dịch, JOIN, tối ưu truy vấn',
  MongoDB: 'Cơ sở dữ liệu: khi nào dùng NoSQL, chỉ mục và chuẩn hóa dữ liệu',
  Redis: 'Bộ nhớ đệm: chiến lược cache, hết hạn, nhất quán dữ liệu',
  REST: 'Mạng và Web: HTTP, REST, mã trạng thái, xác thực, CORS',
  GraphQL: 'Mạng và Web: so sánh GraphQL với REST, vấn đề N+1',
  NestJS: 'Mạng và Web: thiết kế API, xác thực, phân quyền',
  Express: 'Mạng và Web: thiết kế API, middleware, xác thực',
  React: 'Giao diện web: quản lý trạng thái, hiệu năng render, vòng đời component',
  Docker: 'Git và quy trình phát triển: container, CI/CD, triển khai an toàn',
  Git: 'Git và quy trình phát triển: nhánh, merge và rebase, review mã',
  'CI/CD': 'Git và quy trình phát triển: CI/CD, kiểm thử tự động, phát hành',
};

const LEVEL_FOCUS: Record<string, string[]> = {
  STUDENT: ['Mảng và chuỗi: two pointers, cửa sổ trượt, độ phức tạp', 'Cấu trúc dữ liệu: stack, queue, bảng băm'],
  JUNIOR: ['Mảng và chuỗi: two pointers, cửa sổ trượt, độ phức tạp', 'Cấu trúc dữ liệu: bảng băm, cây, BFS và DFS'],
  MID: ['Cấu trúc dữ liệu và giải thuật: cây, đồ thị, quy hoạch động', 'Thiết kế hệ thống nhỏ: cache, phân trang, xử lý đồng thời'],
  SENIOR: ['Thiết kế hệ thống: mở rộng, nhất quán, chịu lỗi', 'Đánh đổi kỹ thuật và dẫn dắt review mã'],
};

const LEVEL_LABEL: Record<string, string> = { STUDENT: 'sinh viên', JUNIOR: 'junior', MID: 'middle', SENIOR: 'senior' };
const FOUNDATION = 'Cấu trúc dữ liệu và giải thuật: độ phức tạp, bảng băm, cây, đồ thị';

/** The skills a text mentions, each once, in a stable order. */
export function detectSkills(text: string): string[] {
  const words = normalize(text);
  const found = Object.entries(SKILLS)
    .filter(([, spellings]) => spellings.some((spelling) => words.includes(normalize(spelling))))
    .map(([name]) => name);

  return [...found, ...SYMBOL_SKILLS.filter(([, pattern]) => pattern.test(text)).map(([name]) => name)];
}

const unique = (items: string[]) => [...new Set(items)];

function focusFor(skills: string[], extra: string[]): string[] {
  // One line per topic ("Git và quy trình phát triển: ..."), so two skills of the same topic do not repeat it.
  const byTopic = new Map<string, string>();

  for (const item of [...extra, ...skills.flatMap((skill) => FOCUS[skill] ?? []), FOUNDATION]) {
    const topic = item.split(':')[0] ?? item;

    if (!byTopic.has(topic)) {
      byTopic.set(topic, item);
    }
  }

  return [...byTopic.values()].slice(0, 8);
}

const EDUCATION = /(đại học|dai hoc|university|college|cao đẳng|cao dang|học viện|hoc vien|institute|bachelor|cử nhân|cu nhan|kỹ sư|ky su|gpa)/i;
const PERIOD = /((19|20)\d{2})\s*[-–—~]\s*(((19|20)\d{2})|nay|present|hiện tại|hien tai|now)/i;
const ROLE = /(developer|engineer|intern|thực tập|thuc tap|lập trình viên|lap trinh vien|kỹ sư phần mềm|backend|frontend|fullstack|full-stack|tester|devops)/i;

const HEADING = /^(?:kỹ năng|ky nang|skills?|kinh nghiệm(?: làm việc)?|kinh nghiem|work experience|experience|employment|dự án|du an|projects?|học vấn|hoc van|education|mục tiêu(?: nghề nghiệp)?|objective|tóm tắt|summary|thông tin(?: liên hệ)?|contact|chứng chỉ|certifications?|giải thưởng|awards?|sở thích|interests?)\s*:?$/i;
const EXPERIENCE_HEADING = /^(?:kinh nghiệm(?: làm việc)?|kinh nghiem|work experience|experience|employment|dự án|du an|projects?)\s*:?$/i;

/** The lines under the experience or project headings, when the CV has such headings; null when it does not. */
function experienceLines(lines: string[]): string[] | null {
  const picked: string[] = [];
  let inside = false;
  let found = false;

  for (const line of lines) {
    if (HEADING.test(line)) {
      inside = EXPERIENCE_HEADING.test(line);
      found ||= inside;
      continue;
    }

    if (inside) {
      picked.push(line);
    }
  }

  return found ? picked : null;
}

/** Read what a CV states by matching skills, periods, roles and school names. It cannot judge quality, and says so. */
export function analyzeCv(text: string): Record<string, unknown> {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const skills = detectSkills(text);
  const education = unique(lines.filter((line) => EDUCATION.test(line) && line.length <= 200 && !HEADING.test(line))).slice(0, 5);
  const experience: { role: string; detail: string }[] = [];
  const section = experienceLines(lines);

  if (section) {
    // Under an experience heading every line is an entry: "role: what was done" splits at the first colon or dash.
    for (const line of section) {
      if (experience.length >= 8) break;

      const split = /^(.{3,100}?)\s*(?::|\s[-–—]\s)\s*(.+)$/.exec(line);

      experience.push(split ? { role: split[1]!.trim(), detail: split[2]!.trim().slice(0, 300) } : { role: line.slice(0, 150), detail: '' });
    }
  } else {
    lines.forEach((line, index) => {
      if (experience.length >= 8 || line.length < 6 || line.length > 150 || HEADING.test(line) || !(PERIOD.test(line) || ROLE.test(line)) || EDUCATION.test(line)) return;

      const next = lines[index + 1] ?? '';

      experience.push({ role: line, detail: next.length > 0 && next.length <= 300 && !HEADING.test(next) && !PERIOD.test(next) && !ROLE.test(next) ? next : '' });
    });
  }

  return {
    summary: `Hồ sơ nhắc tới ${skills.length ? `các kỹ năng ${skills.slice(0, 10).join(', ')}` : 'chưa rõ kỹ năng nào trong danh sách nhận diện'}; tìm thấy ${experience.length} mục kinh nghiệm và ${education.length} mục học vấn. Đây là kết quả trích tự động bằng từ khóa, hãy kiểm tra và sửa trước khi xác nhận.`,
    skills,
    experience,
    education,
    interviewFocus: focusFor(skills, []),
  };
}

/** Summarise a questionnaire from what the candidate typed. Nothing is guessed beyond those fields. */
export function analyzeQuestionnaire(answersJson: string): Record<string, unknown> {
  let answers: Record<string, unknown>;

  try {
    answers = JSON.parse(answersJson) as Record<string, unknown>;
  } catch {
    answers = {};
  }

  const level = typeof answers['level'] === 'string' ? answers['level'] : 'JUNIOR';
  const years = Number(answers['yearsExperience']);
  const hours = Number(answers['weeklyHours']);
  const languages = Array.isArray(answers['languages']) ? answers['languages'].filter((item): item is string => typeof item === 'string') : [];
  const strengths = typeof answers['strengths'] === 'string' ? answers['strengths'] : '';
  const goals = typeof answers['goals'] === 'string' ? answers['goals'] : '';
  const skills = unique([...languages.map((language) => detectSkills(language)[0] ?? language), ...detectSkills(`${strengths} ${goals}`)]);
  const parts = [
    `Trình độ ${LEVEL_LABEL[level] ?? level}${Number.isFinite(years) ? `, ${years} năm kinh nghiệm` : ''}`,
    languages.length ? `dùng ${languages.join(', ')}` : '',
    goals ? `mục tiêu: ${goals}` : '',
    Number.isFinite(hours) ? `luyện tập khoảng ${hours} giờ mỗi tuần` : '',
  ].filter(Boolean);

  return { summary: `${parts.join('; ')}.`, skills, interviewFocus: focusFor(skills, LEVEL_FOCUS[level] ?? []) };
}
