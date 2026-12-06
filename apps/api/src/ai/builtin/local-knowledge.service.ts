import { Injectable } from '@nestjs/common';

import { normalize } from '../../interview/knowledge-reference.js';
import { PROJECT_SECTIONS, relevantSections, sentencesOf, type ProjectSection } from '../../assistant/project-knowledge.js';
import { PrismaService } from '../../prisma/prisma.service.js';

/** Question words and connectives that say nothing about the topic, without diacritics. */
const STOP: Record<string, true> = Object.fromEntries(
  ['la', 'va', 'cua', 'co', 'khong', 'the', 'nao', 'gi', 'de', 'cho', 'mot', 'cac', 'nhung', 'duoc', 'trong', 'khi', 'nhu', 'voi', 'hay', 'bao', 'nhieu', 'sao', 'tai', 'vi', 'thi', 'bi', 'ra', 'vao', 'em', 'minh', 'toi', 'ban', 'can', 'phai', 'o', 'da', 'se', 'cung', 'nay', 'do', 'nen', 'lam', 'dung', 'gom', 'nhung', 'cach', 'hoat', 'dong', 'giai', 'thich', 'su', 'khac', 'biet'].map((word) => [word, true] as const),
);

const DIFFICULTY: Record<string, string> = { EASY: 'dễ', MEDIUM: 'trung bình', HARD: 'khó' };

/** Minimum weighted query coverage for knowledge matches, and minimum rank score for project passages. */
const KNOWLEDGE_MIN = 0.6;
const SECTION_MIN = 0.6;

const tokens = (text: string, accented: boolean) =>
  (accented ? text.toLowerCase().split(/[^\p{L}\p{N}]+/u) : normalize(text).trim().split(' ')).filter((token) => token.length > 1 && !STOP[normalize(token).trim()]);

export interface LocalAnswer {
  text: string;
  /** Other curated questions close to this one, offered apart from the answer so that they are not mixed into it. */
  related?: string[];
  /** KNOWLEDGE: a question of the bank; PROJECT: a passage of the system document; NONE: nothing matched. */
  kind: 'KNOWLEDGE' | 'PROJECT' | 'NONE';
}

interface Doc {
  /** Words with diacritics, and the same words stripped of them; the title's words count extra. */
  words: Set<string>;
  head: Set<string>;
  plainWords: Set<string>;
  plainHead: Set<string>;
}

interface KnowledgeItem {
  question: string;
  difficulty: string;
  keyPoints: string[];
  referenceAnswer: string;
  commonMistakes: string[];
  topic: { name: string };
}

/** Building the word sets of every question is the costly part of answering, so they are kept for a minute. */
const INDEX_TTL_MS = 60_000;

const bullets = (items: string[]) => items.map((item) => `- ${item}`).join('\n');

/**
 * Answers a question without any model: it finds the closest curated question (interview knowledge) or passage of the
 * system document and returns what is written there. It does not reason beyond that, and says so when nothing matches.
 */
@Injectable()
export class LocalKnowledgeService {
  private cache?: { at: number; entries: { item: KnowledgeItem; doc: Doc }[] };

  constructor(private readonly prisma: PrismaService) {}

  private async knowledge() {
    if (this.cache && Date.now() - this.cache.at < INDEX_TTL_MS) return this.cache.entries;

    const items = await this.prisma.knowledgeQuestion.findMany({
      where: { isActive: true },
      select: { question: true, difficulty: true, keyPoints: true, referenceAnswer: true, commonMistakes: true, topic: { select: { name: true } } },
    });
    const entries = items.map((item) => ({ item, doc: this.doc(item.question, `${item.topic.name} ${item.keyPoints.join(' ')} ${item.referenceAnswer}`) }));

    this.cache = { at: Date.now(), entries };

    return entries;
  }

  /** Curated questions closest to the text, best first; used to give an external model the right reference. */
  async related(question: string, limit: number) {
    const ranked = this.rank(question, await this.knowledge());

    return ranked.filter((entry) => entry.coverage >= KNOWLEDGE_MIN).slice(0, limit).map((entry) => entry.item);
  }

  async answer(question: string): Promise<LocalAnswer> {
    const knowledge = this.rank(question, await this.knowledge());
    // A section whose match terms occur in the question gets a head start over a section that only shares common words.
    const termHits = new Set(relevantSections(question, PROJECT_SECTIONS.length).map((section) => section.title));
    // The share of the question's words that a section's title names: the section a question is about beats one that only mentions the same words.
    const accented = /[^\p{ASCII}]/u.test(question);
    const asked = new Set(tokens(question, accented));
    const titleShare = (section: ProjectSection) => {
      const title = new Set(tokens(section.title, accented));

      return asked.size ? [...asked].filter((word) => title.has(word)).length / asked.size : 0;
    };
    const sections = this.rank(question, PROJECT_SECTIONS.map((item) => ({ item, doc: this.doc(item.title, `${item.terms.join(' ')} ${item.body}`), boost: (termHits.has(item.title) ? 0.3 : 0) + 0.6 * titleShare(item) })));
    const bestKnowledge = knowledge.find((entry) => entry.coverage >= KNOWLEDGE_MIN);
    const bestSection = sections[0];

    // A question that uses the document's own terms ("gợi ý", "hết lượt") is about the system unless a curated question explains it much better.
    const margin = termHits.size ? 0.2 : 0;

    if (bestKnowledge && bestKnowledge.ratio >= (bestSection?.ratio ?? 0) + margin) {
      const { item } = bestKnowledge;
      const alsoAsk = knowledge.filter((entry) => entry !== bestKnowledge && entry.coverage >= KNOWLEDGE_MIN)
        .slice(0, 2).map((entry) => entry.item.question);

      return {
        kind: 'KNOWLEDGE',
        text: [
          `Theo ngân hàng kiến thức, câu hỏi gần nhất là: "${item.question}" (${item.topic.name}, mức ${DIFFICULTY[item.difficulty] ?? item.difficulty}).`,
          `Trả lời: ${item.referenceAnswer}`,
          `Các ý chính cần nêu:\n${bullets(item.keyPoints)}`,
          item.commonMistakes.length ? `Lỗi thường gặp:\n${bullets(item.commonMistakes)}` : '',
        ].filter(Boolean).join('\n\n'),
        related: alsoAsk,
      };
    }

    // Which section answers is decided on the whole section; inside it only the sentences that match are quoted, so neither the rest of the
    // section nor another section is attached to the answer.
    if (bestSection && bestSection.ratio >= SECTION_MIN) {
      const section = bestSection.item;
      // "Gồm những bước nào", "diễn ra thế nào", "là gì": the section named by the question is the answer as a whole, in its own order.
      if (/ (gom|buoc|quy trinh|dien ra|tong quan|la gi|nhu the nao) /.test(normalize(question)) && titleShare(section) >= 0.5) {
        return { kind: 'PROJECT', text: `${section.title}\n${section.body}` };
      }

      const inside = this.rank(question, this.passages().filter((passage) => passage.section === section).map((passage) => ({ item: passage, doc: passage.doc })));
      const best = inside[0];
      const answering = best && best.coverage > 0 ? inside.filter((entry) => entry.coverage > 0 && entry.ratio >= best.ratio * 0.55).slice(0, 2).map((entry) => entry.item).sort((a, b) => a.index - b.index) : [];

      return { kind: 'PROJECT', text: `${section.title}\n${answering.length ? answering.map((passage) => passage.sentence).join(' ') : section.body}` };
    }

    return {
      kind: 'NONE',
      text: `Mình chưa tìm thấy nội dung phù hợp trong tài liệu hệ thống hay ngân hàng kiến thức. Bạn có thể hỏi về cách hệ thống hoạt động (${PROJECT_SECTIONS.map((section) => section.title.toLowerCase()).join('; ')}) hoặc một khái niệm lập trình có trong ngân hàng câu hỏi (mảng và chuỗi, cấu trúc dữ liệu, JavaScript và TypeScript, SQL, HTTP và REST, Git, thiết kế API, frontend, OOP và design pattern, kiểm thử và Docker, bảo mật, thiết kế hệ thống, hệ điều hành và mạng, kỹ năng phỏng vấn hành vi, Python, Java, C#, C++).`,
    };
  }

  private passageIndex?: { section: ProjectSection; sentence: string; index: number; doc: Doc }[];

  /** Every sentence of the system document with its own words only: the section's title and match terms are left out, or every sentence of a section would match whatever its title matches. */
  private passages() {
    this.passageIndex ??= PROJECT_SECTIONS.flatMap((section) =>
      sentencesOf(section.body).map((sentence, index) => ({ section, sentence, index, doc: this.doc('', sentence) })),
    );

    return this.passageIndex;
  }

  private doc(head: string, body: string): Doc {
    const headWords = new Set(tokens(head, true));
    const plainHead = new Set(tokens(head, false));

    return { head: headWords, words: new Set([...headWords, ...tokens(body, true)]), plainHead, plainWords: new Set([...plainHead, ...tokens(body, false)]) };
  }

  /**
   * Score each document by the share of the question's informative words it contains (rarer words weigh more), best first.
   * Words are compared with their diacritics when the question has any ("gợi" is not "gói" or "gọi"), without them otherwise.
   */
  private rank<T>(question: string, entries: { item: T; doc: Doc; boost?: number }[]) {
    const accented = /[^\p{ASCII}]/u.test(question);
    const query = [...new Set(tokens(question, accented))];
    const wordsOf = (doc: Doc) => (accented ? doc.words : doc.plainWords);
    const headOf = (doc: Doc) => (accented ? doc.head : doc.plainHead);

    if (!query.length) return [];

    const idf = new Map(query.map((word) => [word, Math.log(1 + entries.length / (1 + entries.filter((entry) => wordsOf(entry.doc).has(word)).length))]));
    const total = [...idf.values()].reduce((sum, value) => sum + value, 0);

    return entries
      .map(({ item, doc, boost = 0 }) => {
        let matched = 0;
        let titleMatched = 0;
        let hits = 0;
        for (const word of query) {
          if (!wordsOf(doc).has(word)) continue;
          const weight = idf.get(word)!;
          matched += weight;
          hits += 1;
          if (headOf(doc).has(word)) titleMatched += weight;
        }

        // Title words help break ties, but cannot make a partial match pass the coverage gate.
        const coverage = hits < Math.min(2, query.length) ? 0 : matched / total;
        const ratio = hits < Math.min(2, query.length) && boost === 0
          ? 0
          : (matched + 0.5 * titleMatched) / total + boost - wordsOf(doc).size * 1e-5;
        return { item, coverage, ratio };
      })
      .sort((a, b) => b.ratio - a.ratio);
  }
}
