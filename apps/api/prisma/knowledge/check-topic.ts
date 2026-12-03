/**
 * Validate one topic file under development:  pnpm exec tsx prisma/knowledge/check-topic.ts <slug>
 * Loads prisma/knowledge/topic-<slug>.ts (export const knowledge: KnowledgeEntry[]), runs the same checks as the seed.
 */
import { toKnowledge, type KnowledgeEntry } from './types.js';
import { checked } from './validate.js';

const slug = process.argv[2];

if (!slug) {
  throw new Error('Usage: tsx prisma/knowledge/check-topic.ts <slug>');
}

const module = (await import(`./topic-${slug}.js`)) as { knowledge: KnowledgeEntry[] };
const items = checked(toKnowledge(module.knowledge), slug);
const byDifficulty = { EASY: 0, MEDIUM: 0, HARD: 0 };

for (const item of items) {
  byDifficulty[item.difficulty] += 1;

  if (item.keyPoints.length < 4 || item.keyPoints.length > 6) {
    throw new Error(`"${item.question.slice(0, 50)}": cần 4 đến 6 ý chính, có ${item.keyPoints.length}.`);
  }
}

console.log(`${slug}: ${items.length} câu hỏi hợp lệ`, byDifficulty);
