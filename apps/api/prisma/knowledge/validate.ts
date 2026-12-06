import { normalize } from '../../src/interview/knowledge-reference.js';
import type { KnowledgeWithTerms } from './types.js';

/** Fail the seed early when a term would match by accident (too short) or a question has no match terms. */
export function checked(items: KnowledgeWithTerms[], topic: string): KnowledgeWithTerms[] {
  const questions = new Set<string>();

  items.forEach((item, index) => {
    if (questions.has(item.question)) {
      throw new Error(`${topic}, câu ${index + 1}: câu hỏi bị trùng.`);
    }

    questions.add(item.question);

    if (item.keyPointTerms.length !== item.keyPoints.length) {
      throw new Error(`${topic}, câu ${index + 1}: ${item.keyPoints.length} ý chính nhưng ${item.keyPointTerms.length} nhóm từ khóa.`);
    }

    for (const term of [...item.keyPointTerms.flat(), ...(item.extraPoints ?? []).flatMap((point) => point.terms)]) {
      const tooShort = term.split('+').some((part) => !/[=<>[\]{}:]/.test(part) && normalize(part).trim().length < 2);

      if (tooShort) {
        throw new Error(`${topic}, câu ${index + 1}: từ khóa "${term}" quá ngắn, sẽ khớp nhầm.`);
      }
    }
  });

  return items;
}
