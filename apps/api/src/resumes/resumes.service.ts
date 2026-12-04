import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, UnsupportedMediaTypeException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import mammoth from 'mammoth';
import { extractText, getDocumentProxy } from 'unpdf';

import { asText } from '../ai/ai-output.js';
import { AiError } from '../ai/ai.error.js';
import { AiService } from '../ai/ai.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface UploadedFile {
  originalname: string;
  size: number;
  buffer: Buffer;
}

/** The structure the user reviews and confirms; also what the interview prompt receives. */
export interface CvData {
  summary: string;
  skills: string[];
  experience: { role: string; detail: string }[];
  education: string[];
  interviewFocus: string[];
}

export const MAX_CV_BYTES = 5 * 1024 * 1024;
const MAX_TEXT_CHARS = 50_000;

const strings = (value: unknown, maxItems: number, maxLength: number): string[] =>
  (Array.isArray(value) ? value : [])
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxLength));

/** Coerce untrusted JSON (AI output or user edits) into the CvData shape, bounding every field. */
export function parseCvData(input: unknown): CvData {
  const source = typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {};
  const experience = (Array.isArray(source['experience']) ? source['experience'] : [])
    .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
    .slice(0, 20)
    .map((item) => ({ role: asText(item['role']).slice(0, 150), detail: asText(item['detail']).slice(0, 600) }))
    .filter((item) => item.role || item.detail);

  return {
    summary: asText(source['summary']).slice(0, 2000),
    skills: strings(source['skills'], 50, 80),
    experience,
    education: strings(source['education'], 20, 200),
    interviewFocus: strings(source['interviewFocus'], 20, 200),
  };
}

@Injectable()
export class ResumesService {
  private readonly logger = new Logger(ResumesService.name);
  private readonly storageDir: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
    config: ConfigService,
  ) {
    this.storageDir = config.get<string>('CV_STORAGE_DIR') ?? join(process.cwd(), 'storage', 'resumes');
  }

  /** UC08 - store the file privately (outside any web root) under a random key, then extract and analyse. */
  async upload(userId: string, file: UploadedFile | undefined) {
    if (!file || file.size === 0) {
      throw new BadRequestException(['Vui lòng chọn tệp CV.']);
    }

    const format = detectFormat(file);

    if (!format) {
      throw new UnsupportedMediaTypeException('Chỉ hỗ trợ tệp PDF hoặc DOCX hợp lệ.');
    }

    const storageKey = `${randomUUID()}.${format.toLowerCase()}`;
    const now = new Date();

    await mkdir(this.storageDir, { recursive: true });
    await writeFile(join(this.storageDir, storageKey), file.buffer, { mode: 0o600 });

    let resume: { id: string };

    try {
      // consent_at must not be later than created_at, so both come from the same clock reading.
      resume = await this.prisma.resume.create({
        data: {
          userProfileId: userId,
          storageKey,
          originalName: file.originalname.replace(/^.*[\\/]/, '').slice(0, 255) || `cv.${format.toLowerCase()}`,
          format,
          sizeBytes: BigInt(file.size),
          consentedAt: now,
          createdAt: now,
        },
        select: { id: true },
      });
    } catch (error) {
      await rm(join(this.storageDir, storageKey), { force: true });
      throw error;
    }

    return this.analyze(userId, resume.id);
  }

  /** Extract text (outside any transaction), then ask the AI for a structured summary. Retry-safe. */
  async analyze(userId: string, resumeId: string) {
    const resume = await this.owned(userId, resumeId);

    if (resume.fileDeletedAt) {
      throw new ConflictException('Tệp CV đã bị xóa.');
    }

    try {
      let text = resume.extractedText?.trim() ?? '';

      if (!text) {
        const buffer = await readFile(join(this.storageDir, resume.storageKey));

        text = (await extractPlainText(resume.format, buffer)).trim().slice(0, MAX_TEXT_CHARS);

        if (!text) {
          return await this.fail(resumeId, 'EMPTY_TEXT');
        }

        await this.prisma.resume.update({ where: { id: resumeId }, data: { status: 'EXTRACTED', extractedText: text, errorCode: null } });
      }

      const { data, promptVersionId } = await this.ai.runJson('CV', { cv: text.slice(0, 12_000) });
      const analysis = parseCvData(data);

      // An answer with nothing usable is a failed analysis, not an empty summary the user would have to confirm.
      if (!analysis.summary && analysis.skills.length === 0 && analysis.experience.length === 0) {
        return await this.fail(resumeId, 'AI_BAD_OUTPUT');
      }

      await this.prisma.resume.update({
        where: { id: resumeId },
        data: { status: 'ANALYZED', aiData: analysis as unknown as Prisma.InputJsonObject, promptVersionId, errorCode: null },
      });
    } catch (error) {
      this.logger.warn(`CV ${resumeId} failed: ${String(error)}`);

      return this.fail(resumeId, error instanceof AiError ? error.code : 'EXTRACT_ERROR');
    }

    return this.get(userId, resumeId);
  }

  private async fail(resumeId: string, errorCode: string) {
    const failed = await this.prisma.resume.update({ where: { id: resumeId }, data: { status: 'FAILED', errorCode } });

    return this.present(failed);
  }

  private async owned(userId: string, resumeId: string) {
    const resume = await this.prisma.resume.findFirst({ where: { id: resumeId, userProfileId: userId } });

    if (!resume) {
      throw new NotFoundException('Không tìm thấy CV.');
    }

    return resume;
  }

  list(userId: string) {
    return this.prisma.resume
      .findMany({ where: { userProfileId: userId }, orderBy: { createdAt: 'desc' }, include: { confirmations: { orderBy: { confirmedAt: 'desc' }, take: 1 } } })
      .then((rows) => rows.map((row) => ({ ...this.present(row), latestConfirmationId: row.confirmations[0]?.id ?? null })));
  }

  async get(userId: string, resumeId: string) {
    const resume = await this.prisma.resume.findFirst({
      where: { id: resumeId, userProfileId: userId },
      include: { confirmations: { orderBy: { confirmedAt: 'desc' } } },
    });

    if (!resume) {
      throw new NotFoundException('Không tìm thấy CV.');
    }

    return {
      ...this.present(resume),
      confirmations: resume.confirmations.map((row) => ({ id: row.id, confirmedAt: row.confirmedAt, data: row.confirmedData })),
    };
  }

  /** The user reviews and edits the AI result, then confirms it; only confirmed data may personalise a session. */
  async confirm(userId: string, resumeId: string, data: unknown) {
    const resume = await this.owned(userId, resumeId);

    if (resume.status !== 'ANALYZED') {
      throw new ConflictException('CV chưa được phân tích thành công.');
    }

    if (resume.fileDeletedAt) {
      throw new ConflictException('Tệp CV đã bị xóa nên không thể xác nhận thêm.');
    }

    const parsed = parseCvData(data);

    if (!parsed.summary && parsed.skills.length === 0 && parsed.experience.length === 0) {
      throw new BadRequestException(['Cần ít nhất tóm tắt, kỹ năng hoặc kinh nghiệm.']);
    }

    // Pressing Confirm again with the same data returns the existing confirmation instead of piling up copies.
    const latest = await this.prisma.resumeConfirmation.findFirst({ where: { resumeId }, orderBy: { confirmedAt: 'desc' } });

    if (latest && canonicalJson(latest.confirmedData) === canonicalJson(parsed)) {
      return { id: latest.id, confirmedAt: latest.confirmedAt, data: parsed };
    }

    const row = await this.prisma.resumeConfirmation.create({
      data: { resumeId, confirmedData: parsed as unknown as Prisma.InputJsonObject },
    });

    return { id: row.id, confirmedAt: row.confirmedAt, data: parsed };
  }

  /** Remove the stored file. The row stays when sessions reference a confirmation, but the file never does. */
  async remove(userId: string, resumeId: string): Promise<void> {
    const resume = await this.owned(userId, resumeId);

    await rm(join(this.storageDir, resume.storageKey), { force: true });

    const confirmations = await this.prisma.resumeConfirmation.count({ where: { resumeId } });

    if (confirmations === 0) {
      await this.prisma.resume.delete({ where: { id: resumeId } });
    } else {
      // Only the user-confirmed snapshots stay (old sessions use them); the raw text and the unconfirmed AI analysis go with the file.
      await this.prisma.resume.update({
        where: { id: resumeId },
        data: { fileDeletedAt: new Date(), extractedText: null, aiData: Prisma.DbNull },
      });
    }
  }

  /** Used when an account is closed: every CV file of the user is removed, with the same rules as `remove`. */
  async removeAll(userId: string): Promise<void> {
    const rows = await this.prisma.resume.findMany({ where: { userProfileId: userId }, select: { id: true } });

    for (const { id } of rows) {
      await this.remove(userId, id);
    }
  }

  private present(resume: {
    id: string;
    originalName: string;
    format: string;
    sizeBytes: bigint;
    status: string;
    aiData: Prisma.JsonValue | null;
    errorCode: string | null;
    createdAt: Date;
    fileDeletedAt: Date | null;
  }) {
    return {
      id: resume.id,
      originalName: resume.originalName,
      format: resume.format,
      sizeBytes: Number(resume.sizeBytes),
      status: resume.status,
      analysis: resume.aiData,
      errorCode: resume.errorCode,
      createdAt: resume.createdAt,
      fileDeleted: resume.fileDeletedAt !== null,
    };
  }
}

/** Trust the file signature, not the name or MIME type the client sent. */
function detectFormat(file: UploadedFile): 'PDF' | 'DOCX' | null {
  if (file.buffer.subarray(0, 5).toString('latin1') === '%PDF-') {
    return 'PDF';
  }

  const zip = file.buffer[0] === 0x50 && file.buffer[1] === 0x4b && file.buffer[2] === 0x03 && file.buffer[3] === 0x04;

  // A real DOCX package names word/document.xml in its zip directory; any other zip renamed to .docx is refused.
  return zip && file.originalname.toLowerCase().endsWith('.docx') && file.buffer.includes('word/document.xml') ? 'DOCX' : null;
}

async function extractPlainText(format: string, buffer: Buffer): Promise<string> {
  if (format === 'PDF') {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });

    return text;
  }

  return (await mammoth.extractRawText({ buffer })).value;
}

/** JSON text with object keys in a fixed order, so equal data compares equal however PostgreSQL ordered the keys. */
function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(',')}]`;
  }

  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value).toSorted().map((key) => `${JSON.stringify(key)}:${canonicalJson((value as Record<string, unknown>)[key])}`).join(',')}}`;
  }

  return JSON.stringify(value);
}
