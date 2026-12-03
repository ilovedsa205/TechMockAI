import type { LoadedEntry } from './interview.common.js';

/** One key point of a curated question and the terms that show a candidate covered it. */
export type ReferencePoint = {
  text: string;
  terms: string[];
};

/** What a question is graded against; frozen on the question row when it is asked. */
export type ReferenceSnapshot = {
  points: ReferencePoint[];
  answer: string;
};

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

/** Split the key points into the ones the answer touches and the ones it does not. */
export function checkCoverage(snapshot: ReferenceSnapshot, answer: string): { covered: string[]; missing: string[] } {
  const raw = answer.toLowerCase();
  const text = normalize(answer);
  const covered: string[] = [];
  const missing: string[] = [];

  for (const point of snapshot.points) {
    (point.terms.some((term) => termMatches(raw, text, term)) ? covered : missing).push(point.text);
  }

  return { covered, missing };
}

const bullets = (items: string[], empty: string) => (items.length ? items.map((item) => `- ${item}`).join('\n') : empty);

/** Build the snapshot stored on a question from a knowledge item; terms are aligned with key points by index. */
export function buildSnapshot(item: { keyPoints: string[]; keyPointTerms: unknown; referenceAnswer: string }): ReferenceSnapshot {
  const terms = Array.isArray(item.keyPointTerms) ? (item.keyPointTerms as unknown[]) : [];

  return {
    points: item.keyPoints.map((text, index) => {
      const row = terms[index];

      return { text, terms: Array.isArray(row) ? row.filter((term): term is string => typeof term === 'string') : [] };
    }),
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
export function feedbackReference(value: unknown, answer: string): string {
  const snapshot = readSnapshot(value);

  if (!snapshot) {
    return NO_REFERENCE;
  }

  const { covered, missing } = checkCoverage(snapshot, answer);

  return [
    'Ý chính ứng viên ĐÃ nêu (kết quả đối chiếu tự động, đáng tin cậy):',
    bullets(covered, '(chưa có ý nào)'),
    'Ý chính ứng viên CHƯA nêu:',
    bullets(missing, '(không có)'),
    `Đáp án tham chiếu: ${snapshot.answer}`,
  ].join('\n');
}

/** FEEDBACK body written by the server itself: what the answer covered and what it missed. Null when the question has no reference. */
export function feedbackSections(value: unknown, answer: string): string | null {
  const snapshot = readSnapshot(value);

  if (!snapshot) {
    return null;
  }

  const { covered, missing } = checkCoverage(snapshot, answer);

  return [`Ý chính đã nêu (${covered.length}/${snapshot.points.length}):`, bullets(covered, '- chưa có ý nào'), 'Ý chính còn thiếu:', bullets(missing, '- không có')].join('\n');
}

/** HINT: the points still missing, so the hint steers there without stating them. */
export function hintReference(value: unknown, draft: string): string {
  const snapshot = readSnapshot(value);

  if (!snapshot) {
    return NO_REFERENCE;
  }

  return ['Ý chính ứng viên chưa nêu (định hướng gợi ý vào đây, không nêu thẳng):', bullets(checkCoverage(snapshot, draft).missing, '(không có)')].join('\n');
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
 * With a blank draft the candidate has said nothing, so "Bạn đã nói / đề cập / giải thích ..." is a false claim a small model
 * likes to open with. Those sentences are dropped and the rest of the hint is kept; an empty result means the hint is unusable.
 */
export function withoutFalseClaims(text: string, draft: string): string {
  if (draft.trim() !== '') {
    return text;
  }

  const claim = /^Bạn\s+(?:đã|vừa|có)\s+(?:nói|đề cập|giải thích|nêu|trình bày|mô tả|viết|nhắc)/i;

  return text
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !claim.test(sentence.trim()))
    .join(' ')
    .trim();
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

/** Coverage of the candidate's last answer for each discussion question that has a reference. */
export function discussionCoverage(entries: LoadedEntry[]): { question: string; snapshot: ReferenceSnapshot; answered: boolean; covered: string[]; missing: string[] }[] {
  return entries.flatMap((entry) => {
    const snapshot = entry.type === 'QUESTION' ? readSnapshot(entry.question?.referenceSnapshot) : null;

    if (!snapshot || !entry.question) {
      return [];
    }

    const answerText = entries.findLast((candidate) => candidate.type === 'ANSWER' && candidate.answer?.questionId === entry.id)?.answer?.content?.trim();
    const { covered, missing } = answerText ? checkCoverage(snapshot, answerText) : { covered: [], missing: snapshot.points.map((point) => point.text) };

    return [{ question: entry.question.content, snapshot, answered: Boolean(answerText), covered, missing }];
  });
}

/** Share of key points covered over all discussion questions that have a reference (unanswered ones count as zero); null without any. */
export function coverageRatio(entries: LoadedEntry[]): number | null {
  const items = discussionCoverage(entries);
  const total = items.reduce((sum, item) => sum + item.snapshot.points.length, 0);

  return total ? items.reduce((sum, item) => sum + item.covered.length, 0) / total : null;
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
      `Đã nêu ${item.covered.length}/${item.snapshot.points.length} ý chính (đối chiếu tự động, đáng tin cậy):`,
      bullets(item.covered, '(chưa có ý nào)'),
      'Chưa nêu:',
      bullets(item.missing, '(không có)'),
      `Đáp án tham chiếu: ${item.snapshot.answer}`,
    ].join('\n');
  });

  return blocks.length ? blocks.join('\n\n') : NO_REFERENCE;
}
