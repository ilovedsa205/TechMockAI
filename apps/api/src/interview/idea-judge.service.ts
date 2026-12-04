import { Injectable } from '@nestjs/common';

import { AiService } from '../ai/ai.service.js';
import { normalize, type JudgedIdeas, type ReferencePoint, type ReferenceSnapshot } from './knowledge-reference.js';

/** Words that say nothing about an idea; without them two sentences must share real content words to be about the same thing. */
const FILLER = /^(la|va|cua|cho|mot|cac|nhung|de|se|duoc|khi|thi|co|khong|nay|do|trong|voi|nhu|tu|den|neu|vi|ma|cung|rat|hay|the|nao|gi|em|minh|toi|ban)$/;

/** Content words (3 letters or more, no diacritics) of a text. */
function words(text: string): Set<string> {
  return new Set(normalize(text).trim().split(' ').filter((word) => word.length >= 3 && !FILLER.test(word)));
}

/** A quote must be a real stretch of the answer. */
const MIN_QUOTE = 10;
/** Content words a quote must share with an idea (its text and every wording the reference lists for it) to be about that idea. */
const MIN_SHARED = 2;

/**
 * Judges an answer by its ideas the way an interviewer does: a model reads the answer next to every idea of the reference
 * (key points and further valid ideas) and says which ones were expressed, in whatever words, quoting the sentence of the
 * answer that shows it. A small model is eager to please and credits ideas that are not there, so a credit stands only when
 * the quote really is in the answer and speaks of the idea (it shares content words with it). The keyword check stays as
 * the floor, so a model that is down or unsure never lowers a grade.
 */
@Injectable()
export class IdeaJudgeService {
  constructor(private readonly ai: AiService) {}

  /** Null when no model is bound to the GRADING prompt (the built-in engine runs no model) or the model failed: keywords decide then. */
  async judge(snapshot: ReferenceSnapshot, context: { topic: string; question: string; answer: string }): Promise<JudgedIdeas | null> {
    if (await this.ai.isBuiltin('GRADING')) {
      return null;
    }

    const extra = snapshot.extra ?? [];

    try {
      const { data } = await this.ai.runJson('GRADING', {
        ...context,
        ideas: [...snapshot.points.map((point, index) => `C${index + 1}. ${point.text}`), ...extra.map((point, index) => `E${index + 1}. ${point.text}`)].join('\n'),
        reference: snapshot.answer,
      });
      const said = normalize(context.answer);
      const claims = Array.isArray(data['ideas']) ? (data['ideas'] as { id?: unknown; quote?: unknown }[]) : [];
      const core = new Set<number>();
      const more = new Set<number>();

      for (const claim of claims) {
        const match = typeof claim?.id === 'string' ? /^([CE])(\d+)$/i.exec(claim.id.trim()) : null;
        const quote = typeof claim?.quote === 'string' ? normalize(claim.quote) : '';
        const index = match ? Number(match[2]) - 1 : -1;
        const point: ReferencePoint | undefined = match?.[1]?.toUpperCase() === 'C' ? snapshot.points[index] : extra[index];

        if (!point || quote.trim().length < MIN_QUOTE || !said.includes(quote)) {
          continue;
        }

        const idea = words([point.text, ...point.terms].join(' '));

        if ([...words(quote)].filter((word) => idea.has(word)).length >= MIN_SHARED) {
          (match?.[1]?.toUpperCase() === 'C' ? core : more).add(index);
        }
      }

      // "Off topic" only stands when the model also credited nothing: a small model that contradicts itself must not erase a grade.
      return { core: [...core], extra: [...more], offTopic: data['offTopic'] === true && core.size === 0 && more.size === 0 };
    } catch {
      return null;
    }
  }
}
