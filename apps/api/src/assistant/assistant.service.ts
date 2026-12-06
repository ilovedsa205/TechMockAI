import { Injectable } from '@nestjs/common';

import { AiError } from '../ai/ai.error.js';
import { AiService } from '../ai/ai.service.js';
import { LocalKnowledgeService } from '../ai/builtin/local-knowledge.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { projectDocument } from './project-knowledge.js';

export interface AssistantAnswer {
  answer: string;
  /** AI: written by an external model from the project document. LOCAL: found by the built-in knowledge search (no model). */
  source: 'AI' | 'LOCAL';
  /** Why the external model was not used, when it was configured but failed. */
  aiError: string | null;
  /** Other curated questions close to the one asked, kept apart from the answer. */
  related?: string[];
}

@Injectable()
export class AssistantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    private readonly local: LocalKnowledgeService,
  ) {}

  async ask(question: string): Promise<AssistantAnswer> {
    if (await this.ai.usesBuiltinEngine()) {
      return this.fromLocal(question, null);
    }

    try {
      const { content } = await this.ai.run('ASSISTANT', { project: `${projectDocument()}\n\n${await this.catalog()}\n\n${await this.related(question)}`, question });

      return { answer: content, source: 'AI', aiError: null };
    } catch (error) {
      if (!(error instanceof AiError)) throw error;

      return this.fromLocal(question, error.message);
    }
  }

  private async fromLocal(question: string, aiError: string | null): Promise<AssistantAnswer> {
    const { text, related } = await this.local.answer(question);

    return { answer: text, source: 'LOCAL', aiError, ...(related?.length ? { related } : {}) };
  }

  /** Curated answers closest to the question, so an external model grades its reply against the bank rather than memory. */
  private async related(question: string): Promise<string> {
    const items = await this.local.related(question, 3);

    return items.length
      ? ['## Kiến thức liên quan trong ngân hàng câu hỏi', ...items.map((item) => `Câu hỏi: ${item.question}\nTrả lời: ${item.referenceAnswer}\nÝ chính: ${item.keyPoints.join('; ')}`)].join('\n\n')
      : '';
  }

  /** The live catalogue, so the answer reflects what the system holds now rather than what was true when the document was written. */
  private async catalog(): Promise<string> {
    const [topics, positions, plans] = await Promise.all([
      this.prisma.topic.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { name: true, _count: { select: { knowledgeQuestions: { where: { isActive: true } }, codingProblems: { where: { status: 'PUBLISHED' } } } } },
      }),
      this.prisma.jobPosition.findMany({ where: { isActive: true }, orderBy: { name: 'asc' }, select: { name: true } }),
      this.prisma.servicePlan.findMany({
        where: { isPublic: true, isActive: true },
        orderBy: { publishedPrice: 'asc' },
        select: { name: true, publishedPrice: true, currencyCode: true, sessionLimit: true, hintLimit: true, durationDays: true },
      }),
    ]);
    const limit = (value: number | null, unit: string) => (value === null ? `không giới hạn ${unit}` : `${value} ${unit}`);

    return [
      '## Danh mục hiện tại',
      `Vị trí: ${positions.map((item) => item.name).join(', ')}.`,
      ...topics.map((topic) => `Chủ đề "${topic.name}": ${topic._count.knowledgeQuestions} câu hỏi thảo luận, ${topic._count.codingProblems} bài lập trình.`),
      ...plans.map(
        (plan) =>
          `Gói "${plan.name}": ${plan.publishedPrice.toString()} ${plan.currencyCode}, ${limit(plan.sessionLimit, 'lượt phỏng vấn')}, ${limit(plan.hintLimit, 'lượt gợi ý')}, ${plan.durationDays === null ? 'không hết hạn theo ngày' : `${plan.durationDays} ngày`}.`,
      ),
    ].join('\n');
  }
}
