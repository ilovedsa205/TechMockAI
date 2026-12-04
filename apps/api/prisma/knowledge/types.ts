/** One curated interview question with the reference the AI grades against. */
export interface KnowledgeSeed {
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  question: string;
  /** Points a good answer should contain, in the order an interviewer would check them. */
  keyPoints: string[];
  /** Short model answer (2 to 4 sentences). Never shown to the candidate. */
  referenceAnswer: string;
  /** Typical wrong or shallow answers to watch for. */
  commonMistakes: string[];
}

/** A key point and the terms that show an answer covered it (any one term is enough; "a+b" needs both). */
export type KeyPoint = [text: string, terms: string[]];

/** A question written with its match terms next to each key point, so they cannot drift apart. */
export interface KnowledgeEntry {
  difficulty: KnowledgeSeed['difficulty'];
  question: string;
  points: KeyPoint[];
  referenceAnswer: string;
  commonMistakes: string[];
}

/** A further valid idea of an answer (another approach, a trade-off, an edge case) with the terms that show it was said. */
export interface ExtraPoint {
  text: string;
  terms: string[];
}

export type KnowledgeWithTerms = KnowledgeSeed & { keyPointTerms: string[][]; extraPoints?: ExtraPoint[] };

/** Build the entries of a topic: E(difficulty, question, points, answer, mistakes). */
export function entry(difficulty: KnowledgeEntry['difficulty'], question: string, points: KeyPoint[], referenceAnswer: string, commonMistakes: string[]): KnowledgeEntry {
  return { difficulty, question, points, referenceAnswer, commonMistakes };
}

export function toKnowledge(entries: KnowledgeEntry[]): KnowledgeWithTerms[] {
  return entries.map((item) => ({
    difficulty: item.difficulty,
    question: item.question,
    keyPoints: item.points.map(([text]) => text),
    keyPointTerms: item.points.map(([, terms]) => terms),
    referenceAnswer: item.referenceAnswer,
    commonMistakes: item.commonMistakes,
  }));
}
