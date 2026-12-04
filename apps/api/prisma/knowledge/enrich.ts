import { existsSync, readFileSync } from 'node:fs';

import { normalize } from '../../src/interview/knowledge-reference.js';
import type { ExtraPoint, KnowledgeWithTerms } from './types.js';

/**
 * A second, wider layer over the curated reference of a topic, kept in enrich/<slug>.json so the curated files stay readable:
 *  - moreTerms[i] adds other wordings (synonyms, English names, how a candidate would really say it) to key point i;
 *  - extra lists further valid ideas a good answer may contain instead of, or besides, the core key points
 *    (another approach, a trade-off, an edge case, a real-world example).
 */
export interface Enrichment {
  question: string;
  moreTerms: string[][];
  extra: ExtraPoint[];
}

export const TOPIC_SLUGS: Record<string, string> = {
  'Mảng và chuỗi': 'arrays-strings',
  'Cấu trúc dữ liệu': 'data-structures',
  'JavaScript và TypeScript': 'javascript-typescript',
  'Cơ sở dữ liệu và SQL': 'database-sql',
  'Mạng và Web (HTTP, REST)': 'web-http',
  'Git và quy trình phát triển': 'git-process',
  'Đồ thị và cây': 'graphs',
  'Quy hoạch động': 'dp',
  'Sắp xếp và tìm kiếm': 'sorting-search',
  'Tham lam và lịch trình': 'greedy',
  'Ma trận và mô phỏng': 'matrix',
  'Toán và số học': 'math',
  'Đệ quy và quay lui': 'recursion',
  'Backend và thiết kế API': 'backend-api',
  'Frontend (HTML, CSS, React)': 'frontend',
  'OOP và design pattern': 'oop-patterns',
  'Kiểm thử, Docker và DevOps': 'devops-testing',
  'Bảo mật ứng dụng': 'security',
  'Thiết kế hệ thống': 'system-design',
  'Hệ điều hành và mạng máy tính': 'os-network',
  'Phỏng vấn hành vi và kỹ năng mềm': 'behavioral',
  Python: 'python',
  Java: 'java',
  'C# và .NET': 'csharp',
  'C++': 'cpp',
};

export const MIN_EXTRA = 2;
export const MAX_EXTRA = 5;

/** Read enrich/<slug>.json of a topic; a topic without a file keeps its curated reference only. */
export function readEnrichment(topic: string): Enrichment[] {
  const slug = TOPIC_SLUGS[topic];
  const file = new URL(`./enrich/${slug}.json`, import.meta.url);

  return slug && existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Enrichment[]) : [];
}

/**
 * A short single Vietnamese word loses its diacritics when matched ("nén" and "nên", "đi" and "di"), so it would match
 * answers that say nothing about the idea. Longer words and "a+b" pairs are specific enough.
 */
function ambiguous(term: string): boolean {
  return !term.includes('+') && /[^\x00-\x7f]/.test(term) && normalize(term).trim().length <= 3;
}

function merge(terms: string[], more: string[]): string[] {
  const added = more.map((term) => term.trim()).filter(Boolean);
  const bad = added.find(ambiguous);

  if (bad) {
    throw new Error(`Từ khóa tiếng Việt "${bad}" quá ngắn, bỏ dấu rồi sẽ trùng từ thông dụng.`);
  }

  return [...new Set([...terms, ...added])];
}

/** Apply the enrichment of a topic; every entry must name a curated question and fit its key points. */
export function enriched(items: KnowledgeWithTerms[], topic: string): KnowledgeWithTerms[] {
  const entries = readEnrichment(topic);
  const byQuestion = new Map(entries.map((entry) => [entry.question, entry]));

  if (byQuestion.size !== entries.length) {
    throw new Error(`${topic}: enrich có câu hỏi bị lặp.`);
  }

  const known = new Set(items.map((item) => item.question));

  for (const question of byQuestion.keys()) {
    if (!known.has(question)) {
      throw new Error(`${topic}: enrich nói về câu hỏi không có trong ngân hàng: "${question.slice(0, 60)}".`);
    }
  }

  return items.map((item) => {
    const entry = byQuestion.get(item.question);

    if (!entry) {
      return item;
    }

    if (entry.moreTerms.length !== item.keyPoints.length) {
      throw new Error(`${topic}: "${item.question.slice(0, 60)}" có ${item.keyPoints.length} ý chính nhưng moreTerms có ${entry.moreTerms.length} nhóm.`);
    }

    if (entry.extra.length < MIN_EXTRA || entry.extra.length > MAX_EXTRA) {
      throw new Error(`${topic}: "${item.question.slice(0, 60)}" cần từ ${MIN_EXTRA} đến ${MAX_EXTRA} ý bổ sung, hiện có ${entry.extra.length}.`);
    }

    return {
      ...item,
      keyPointTerms: item.keyPointTerms.map((terms, index) => merge(terms, entry.moreTerms[index] ?? [])),
      extraPoints: entry.extra.map((point) => ({ text: point.text.trim(), terms: merge([], point.terms) })),
    };
  });
}
