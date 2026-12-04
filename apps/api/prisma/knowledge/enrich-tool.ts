import { readEnrichment, TOPIC_SLUGS } from './enrich.js';
import { knowledgeByTopic } from './index.js';

/**
 * pnpm exec tsx prisma/knowledge/enrich-tool.ts dump "<chủ đề>"   curated questions of a topic with index, key points and terms
 * pnpm exec tsx prisma/knowledge/enrich-tool.ts check "<chủ đề>"  validate enrich/<slug>.json and report coverage
 */
const [command, topic] = process.argv.slice(2);
const items = topic ? knowledgeByTopic[topic] : undefined;

if (!command || !topic || !items) {
  throw new Error(`Cách dùng: dump|check "<chủ đề>". Chủ đề hợp lệ: ${Object.keys(TOPIC_SLUGS).join('; ')}`);
}

if (command === 'dump') {
  console.log(
    JSON.stringify(
      items.map((item, index) => ({
        n: index + 1,
        difficulty: item.difficulty,
        question: item.question,
        keyPoints: item.keyPoints,
        terms: item.keyPointTerms,
        referenceAnswer: item.referenceAnswer,
      })),
      null,
      1,
    ),
  );
} else {
  const entries = readEnrichment(topic);
  const missing = items.filter((item) => !entries.some((entry) => entry.question === item.question));
  const withExtra = items.filter((item) => (item.extraPoints?.length ?? 0) > 0).length;

  console.log(`${topic}: ${items.length} câu hỏi, ${entries.length} mục enrich, ${withExtra} câu có ý bổ sung, thiếu ${missing.length}.`);
  missing.slice(0, 10).forEach((item) => console.log(`  thiếu: ${item.question.slice(0, 80)}`));

  if (missing.length > 0) {
    process.exitCode = 1;
  }
}
