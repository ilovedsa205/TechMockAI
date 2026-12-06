import type { LoadedEntry } from './interview.common.js';
import { discussionLevelGuide, formCoaching, questionParts } from './question-form.js';

/** One key point of a curated question and the terms that show a candidate covered it. */
export type ReferencePoint = {
  text: string;
  terms: string[];
};

/** What a question is graded against; frozen on the question row when it is asked. `extra` holds further valid ideas of another kind. */
export type ReferenceSnapshot = {
  points: ReferencePoint[];
  extra?: ReferencePoint[];
  answer: string;
};

/** What a model judged the answer to contain; indexes point into the key points (core) and the further ideas (extra). */
export type JudgedIdeas = { core: number[]; extra: number[]; offTopic: boolean };

export type Coverage = {
  /** Key points the answer touched. */
  covered: string[];
  /** Key points it did not touch. */
  missing: string[];
  /** Further valid ideas the answer touched: another correct way to answer. */
  also: string[];
  /** Ideas that count: a valid idea of another kind stands in for a key point that was not named, up to the number of key points. */
  credited: number;
};

function isIndexes(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((item) => Number.isInteger(item));
}

/** Read a stored idea check back; anything that is not the expected shape is ignored (keywords decide then). */
export function readJudged(value: unknown): JudgedIdeas | null {
  const row = value as { core?: unknown; extra?: unknown; offTopic?: unknown } | null;

  return row && isIndexes(row.core) && isIndexes(row.extra) && typeof row.offTopic === 'boolean' ? { core: row.core, extra: row.extra, offTopic: row.offTopic } : null;
}

const NO_REFERENCE = 'Không có tài liệu tham chiếu cho câu hỏi này.';

/** Lower case, no diacritics, punctuation as single spaces, padded so whole words can be matched with includes(). */
export function normalize(text: string): string {
  const plain = text.toLowerCase().normalize('NFD').replace(/\p{M}+/gu, '').replace(/đ/g, 'd');

  return ` ${plain.replace(/[^a-z0-9]+/g, ' ').trim()} `;
}

const SYMBOLS = /[=<>[\]{}:]/;

/** A term matches when every "+"-joined part occurs: as whole words, or as raw text when it holds symbols like === or {0: 1}. */
function termMatches(raw: string, normalizedAnswer: string, term: string): boolean {
  return term.split('+').every((part) => {
    if (SYMBOLS.test(part)) {
      return raw.includes(part.trim().toLowerCase());
    }

    const needle = normalize(part).trim();

    return needle !== '' && normalizedAnswer.includes(` ${needle} `);
  });
}

/**
 * Split the ideas of the reference into the ones the answer touches and the ones it does not. An idea counts when a keyword
 * matches or the model that judged the answer found it expressed in other words; a model that found the whole answer off
 * topic vetoes every keyword hit, because a term said about another subject proves nothing.
 */
export function checkCoverage(snapshot: ReferenceSnapshot, answer: string, judged?: JudgedIdeas | null): Coverage {
  const raw = answer.toLowerCase();
  const text = normalize(answer);
  const extra = snapshot.extra ?? [];
  const hits = (points: ReferencePoint[], fromModel: number[] | undefined) =>
    points.map((point, index) => !judged?.offTopic && (point.terms.some((term) => termMatches(raw, text, term)) || Boolean(fromModel?.includes(index))));
  const core = hits(snapshot.points, judged?.core);
  const more = hits(extra, judged?.extra);
  const covered = snapshot.points.filter((_, index) => core[index]).map((point) => point.text);

  return {
    covered,
    missing: snapshot.points.filter((_, index) => !core[index]).map((point) => point.text),
    also: extra.filter((_, index) => more[index]).map((point) => point.text),
    credited: Math.min(snapshot.points.length, covered.length + more.filter(Boolean).length),
  };
}

const bullets = (items: string[], empty: string) => (items.length ? items.map((item) => `- ${item}`).join('\n') : empty);

/** Build the snapshot stored on a question from a knowledge item; terms are aligned with key points by index. */
export function buildSnapshot(item: { keyPoints: string[]; keyPointTerms: unknown; extraPoints?: unknown; referenceAnswer: string }): ReferenceSnapshot {
  const terms = Array.isArray(item.keyPointTerms) ? (item.keyPointTerms as unknown[]) : [];
  const extra = (Array.isArray(item.extraPoints) ? (item.extraPoints as unknown[]) : []).flatMap((row) => {
    const point = row as { text?: unknown; terms?: unknown } | null;

    return typeof point?.text === 'string' && Array.isArray(point.terms) ? [{ text: point.text, terms: point.terms.filter((term): term is string => typeof term === 'string') }] : [];
  });

  return {
    points: item.keyPoints.map((text, index) => {
      const row = terms[index];

      return { text, terms: Array.isArray(row) ? row.filter((term): term is string => typeof term === 'string') : [] };
    }),
    ...(extra.length ? { extra } : {}),
    answer: item.referenceAnswer,
  };
}

/** Read a stored snapshot back, rejecting anything that is not the expected shape. */
export function readSnapshot(value: unknown): ReferenceSnapshot | null {
  if (typeof value !== 'object' || value === null || !('points' in value) || !Array.isArray(value.points) || !('answer' in value) || typeof value.answer !== 'string') {
    return null;
  }

  return value as ReferenceSnapshot;
}

/** FEEDBACK: the server's coverage check of the answer plus the reference answer. */
export function feedbackReference(value: unknown, answer: string, judged?: JudgedIdeas | null): string {
  const snapshot = readSnapshot(value);

  if (!snapshot) {
    return NO_REFERENCE;
  }

  const { covered, missing, also } = checkCoverage(snapshot, answer, judged);

  return [
    'Ý chính ứng viên ĐÃ nêu (kết quả đối chiếu tự động, đáng tin cậy):',
    bullets(covered, '(chưa có ý nào)'),
    ...(also.length ? ['Ý hợp lệ khác ứng viên đã nêu (cách trả lời khác vẫn đúng):', bullets(also, '')] : []),
    'Ý chính ứng viên CHƯA nêu:',
    bullets(missing, '(không có)'),
    `Đáp án tham chiếu: ${snapshot.answer}`,
  ].join('\n');
}

/** FEEDBACK body written by the server itself: what the answer covered and what it missed. Null when the question has no reference. */
export function feedbackSections(value: unknown, answer: string, judged?: JudgedIdeas | null): string | null {
  const snapshot = readSnapshot(value);

  if (!snapshot) {
    return null;
  }

  const { covered, missing, also, credited } = checkCoverage(snapshot, answer, judged);

  return [
    ...(judged?.offTopic ? ['Câu trả lời chưa đi đúng trọng tâm của câu hỏi nên chưa tính ý nào.'] : []),
    `Ý chính đã nêu (${credited}/${snapshot.points.length}):`,
    bullets(covered, '- chưa có ý nào'),
    ...(also.length ? ['Ý hợp lệ khác bạn đã nêu (cách trả lời khác vẫn đúng):', bullets(also, '')] : []),
    'Ý chính còn thiếu:',
    bullets(missing, '- không có'),
  ].join('\n');
}

/**
 * HINT for a discussion question: what kind of answer the question asks for, its parts, what hint number `level` has to do,
 * and the points still missing, so the hint steers there without stating them.
 */
export function hintReference(value: unknown, draft: string, level: number, question: string): string {
  const snapshot = readSnapshot(value);
  const parts = questionParts(question);

  return [
    'Đây là câu thảo luận, không phải câu lập trình: không nhắc tới mã nguồn, đầu vào, đầu ra hay chạy thử.',
    ...formCoaching(question),
    ...(parts.length ? [`Câu hỏi gồm ${parts.length} phần:\n${bullets(parts, '')}`] : []),
    `Cách viết gợi ý số ${level}: ${discussionLevelGuide(level, draft.trim() === '')}`,
    ...(snapshot
      ? ['Ý chính ứng viên chưa nêu (định hướng gợi ý vào đây, không nêu thẳng):', bullets(checkCoverage(snapshot, draft).missing, '(không có)')]
      : [NO_REFERENCE]),
  ].join('\n');
}

/**
 * HINT for a coding question: the problem's own ladder at the level asked, its usual pitfalls and what the latest sample run
 * showed. Rungs above the level stay out, so a hint cannot give away more than the candidate has earned; past the last rung
 * the pitfalls carry on. The rungs below are named so the hint does not repeat what was already said.
 */
export function codingHintReference(problem: { hints: string[]; pitfalls: string[] }, level: number, runSummary: string): string {
  const index = Math.min(Math.max(level, 1), Math.max(problem.hints.length, 1)) - 1;
  const rung = problem.hints[index];

  return [
    rung ? `Thang gợi ý của bài này. Gợi ý số ${level} lấy ý của mức ${index + 1} sau làm lõi, nói lại bằng lời của bạn và gắn với mã nháp và kết quả chạy:\n- ${rung}` : '',
    index > 0 ? `Các mức thấp hơn của thang (ứng viên có thể đã nghe, đừng lặp lại):\n${bullets(problem.hints.slice(0, index), '')}` : '',
    problem.pitfalls.length ? `Lỗi và trường hợp biên thường gặp ở bài này (chọn MỘT điều liên quan nhất tới mã nháp, nêu bằng câu hỏi gợi mở, không liệt kê hết):\n${bullets(problem.pitfalls, '')}` : '',
    runSummary,
  ]
    .filter(Boolean)
    .join('\n');
}

/** A small model sometimes writes all levels in one reply ("Gợi ý số 1: ... Gợi ý số 2: ..."); keep only the requested level. */
export function singleHint(text: string, level: number): string {
  const marker = /Gợi ý(?: số)?\s*(\d+)\s*[:.\-–]\s*/gi;
  const marks = [...text.matchAll(marker)];

  if (marks.length < 2) {
    return text.trim();
  }

  const segments = marks.map((mark, index) => ({
    number: Number(mark[1]),
    body: text.slice((mark.index ?? 0) + mark[0].length, marks[index + 1]?.index ?? text.length).trim(),
  }));

  return (segments.find((segment) => segment.number === level) ?? segments[0])?.body || text.trim();
}

/**
 * "Bạn đã nói / đề cập / giải thích ..." is a claim about the draft that a small model likes to make up. With a blank draft every
 * such sentence is dropped; with a draft, those that say something the draft does not contain. The rest of the hint is kept;
 * an empty result means the hint is unusable.
 */
export function withoutFalseClaims(text: string, draft: string, question = ''): string {
  const claim = /^Bạn\s+(?:(?:đã|vừa|có)\s+(?:nói|đề cập|giải thích|nêu|trình bày|mô tả|viết|nhắc)|đã\s+(?:làm rõ|thể hiện|chỉ ra|cho thấy|dùng|sử dụng|đưa ra))/i;
  const said = normalize(draft);
  const asked = normalize(question);
  // With a draft, a claim stands when what it says the candidate wrote (beyond the question's own words) is mostly in the draft.
  const grounded = (sentence: string) => {
    const claimed = [...new Set(normalize(sentence.replace(claim, '')).trim().split(' ').filter((word) => word.length >= 3 && !asked.includes(` ${word} `)))];

    return draft.trim() !== '' && (claimed.length === 0 || claimed.filter((word) => said.includes(` ${word} `)).length * 2 >= claimed.length);
  };

  return text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !claim.test(sentence.trim()) || grounded(sentence))
    .join(' ')
    .trim();
}

/** Content words of a text: 3 letters or more, no diacritics. */
function contentWords(text: string): Set<string> {
  return new Set(normalize(text).trim().split(' ').filter((word) => word.length >= 3));
}

/** A hint that says what an earlier hint of the same question already said helps nobody: it shares most of its words with one of them. */
export function repeatsEarlierHint(hint: string, earlier: string[]): boolean {
  const words = contentWords(hint);

  return earlier.some((previous) => {
    const other = contentWords(previous);
    const shared = [...words].filter((word) => other.has(word)).length;

    return Math.min(words.size, other.size) > 0 && shared / Math.min(words.size, other.size) >= 0.7;
  });
}

/**
 * A hint must steer, not recite: one that restates several key points of the reference gives the answer away.
 * Points the question itself already names do not count (a hint naturally repeats the question's own words).
 * Levels 1 and 2 may add at most one point, level 3 and above at most two (the specification of UC10).
 */
export function hintGivesAway(value: unknown, hint: string, level: number, question: string): boolean {
  const snapshot = readSnapshot(value);

  if (snapshot === null) {
    return false;
  }

  const known = new Set(checkCoverage(snapshot, question).covered);
  const added = checkCoverage(snapshot, hint).covered.filter((point) => !known.has(point));

  return added.length > (level >= 3 ? 2 : 1);
}

export type QuestionCoverage = Coverage & { question: string; snapshot: ReferenceSnapshot; answered: boolean };

/** Coverage of the candidate's last answer for each discussion question that has a reference; the stored idea check of that answer is honoured. */
export function discussionCoverage(entries: LoadedEntry[]): QuestionCoverage[] {
  return entries.flatMap((entry) => {
    const snapshot = entry.type === 'QUESTION' ? readSnapshot(entry.question?.referenceSnapshot) : null;

    if (!snapshot || !entry.question) {
      return [];
    }

    const answerEntry = entries.findLast((candidate) => candidate.type === 'ANSWER' && candidate.answer?.questionId === entry.id);
    const answerText = answerEntry?.answer?.content?.trim();
    const judged = answerEntry ? readJudged(entries.find((candidate) => candidate.type === 'FEEDBACK' && candidate.feedback?.answerId === answerEntry.id)?.feedback?.judgedIdeas) : null;
    const coverage = answerText ? checkCoverage(snapshot, answerText, judged) : { covered: [], missing: snapshot.points.map((point) => point.text), also: [], credited: 0 };

    return [{ question: entry.question.content, snapshot, answered: Boolean(answerText), ...coverage }];
  });
}

/** Share of the ideas credited over all discussion questions that have a reference (unanswered ones count as zero); null without any. */
export function coverageRatio(entries: LoadedEntry[]): number | null {
  const items = discussionCoverage(entries);
  const total = items.reduce((sum, item) => sum + item.snapshot.points.length, 0);

  return total ? items.reduce((sum, item) => sum + item.credited, 0) / total : null;
}

/** EVALUATION: for every discussion question, the coverage of the candidate's last answer. */
export function evaluationReference(entries: LoadedEntry[]): string {
  const blocks = discussionCoverage(entries).map((item, index) => {
    const head = `Câu thảo luận ${index + 1}: ${item.question.slice(0, 400)}`;

    if (!item.answered) {
      return `${head}\nỨng viên chưa trả lời câu này.`;
    }

    return [
      head,
      `Đã nêu ${item.credited}/${item.snapshot.points.length} ý chính (đối chiếu tự động, đáng tin cậy):`,
      bullets(item.covered, '(chưa có ý nào)'),
      ...(item.also.length ? ['Ý hợp lệ khác đã nêu (cách trả lời khác vẫn đúng):', bullets(item.also, '')] : []),
      'Chưa nêu:',
      bullets(item.missing, '(không có)'),
      `Đáp án tham chiếu: ${item.snapshot.answer}`,
    ].join('\n');
  });

  return blocks.length ? blocks.join('\n\n') : NO_REFERENCE;
}
