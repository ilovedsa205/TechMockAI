import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  ConfigurationStatusDto,
  CreateConfigurationDto,
  CreateTemplateDto,
  PreviewDto,
  PublishVersionDto,
  TemplateStatusDto,
} from './admin-prompts.dto.js';
import {
  checkPromptContent,
  isPromptPurpose,
  PROMPT_PURPOSES,
  PURPOSE_LABELS,
  PURPOSE_VARIABLES,
  renderPrompt,
  REQUIRED_PURPOSES,
  SECRET_PATTERN,
} from './prompt-variables.js';

const configSelect = { id: true, providerName: true, modelName: true, isActive: true } as const;
const RESERVED_PARAMETERS = ['model', 'messages', 'system', 'stream'];

function errorCode(error: unknown): string | undefined {
  return error && typeof error === 'object' && 'code' in error ? String(error.code) : undefined;
}

@Injectable()
export class AdminPromptsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Never leak Prisma errors: map the known ones, hide the rest. */
  private async transaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try {
      return await this.prisma.$transaction(work);
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      const code = errorCode(error);

      if (code === 'P2002') {
        throw new ConflictException('code: Mã mẫu đã tồn tại. Hãy chọn mã khác.');
      }

      if (code === 'P2003' || code === 'P2025') {
        throw new ConflictException('Dữ liệu liên quan vừa thay đổi. Vui lòng tải lại trang.');
      }

      throw new InternalServerErrorException('Không thể lưu thay đổi. Dữ liệu trước đó được giữ nguyên. Vui lòng thử lại.');
    }
  }

  purposes() {
    return PROMPT_PURPOSES.map((purpose) => ({
      purpose,
      label: PURPOSE_LABELS[purpose],
      variables: PURPOSE_VARIABLES[purpose],
      required: REQUIRED_PURPOSES.includes(purpose),
    }));
  }

  async list() {
    const templates = await this.prisma.promptTemplate.findMany({
      orderBy: [{ purpose: 'asc' }, { code: 'asc' }],
      include: {
        _count: { select: { versions: true } },
        versions: {
          orderBy: { versionNumber: 'desc' },
          take: 1,
          select: {
            id: true,
            versionNumber: true,
            createdAt: true,
            aiConfiguration: { select: configSelect },
            admin: { select: { fullName: true } },
          },
        },
      },
    });

    return templates.map(({ versions, _count, ...template }) => ({
      ...template,
      versionCount: _count.versions,
      latestVersion: versions[0] ?? null,
    }));
  }

  async get(id: string) {
    const template = await this.prisma.promptTemplate.findUnique({
      where: { id },
      include: {
        versions: {
          orderBy: { versionNumber: 'desc' },
          select: {
            id: true,
            versionNumber: true,
            content: true,
            createdAt: true,
            aiConfiguration: { select: configSelect },
            admin: { select: { fullName: true } },
          },
        },
      },
    });

    if (!template) {
      throw new NotFoundException('Mẫu prompt không tồn tại. Vui lòng trở về danh sách.');
    }

    return {
      ...template,
      variables: isPromptPurpose(template.purpose) ? PURPOSE_VARIABLES[template.purpose] : [],
    };
  }

  async createTemplate(adminId: string, dto: CreateTemplateDto) {
    if (!isPromptPurpose(dto.purpose)) {
      throw new BadRequestException('purpose: Mục đích không hợp lệ.');
    }

    const purpose = dto.purpose;

    if (dto.content !== undefined) {
      const issues = checkPromptContent(purpose, dto.content);

      if (issues.length) {
        throw new BadRequestException(issues);
      }
    }

    const id = await this.transaction(async (tx) => {
      const template = await tx.promptTemplate.create({ data: { code: dto.code, name: dto.name, purpose } });

      if (dto.content !== undefined && dto.aiConfigurationId !== undefined) {
        await this.requireActiveConfiguration(tx, dto.aiConfigurationId);
        await tx.promptVersion.create({
          data: {
            promptTemplateId: template.id,
            versionNumber: 1,
            aiConfigurationId: dto.aiConfigurationId,
            content: dto.content,
            adminId,
          },
        });
      }

      return template.id;
    });

    return this.get(id);
  }

  private async requireActiveConfiguration(tx: Prisma.TransactionClient, id: string) {
    const rows = await tx.$queryRaw<{ isActive: boolean }[]>`
      SELECT con_hieu_luc AS "isActive" FROM cau_hinh_ai WHERE id = ${id}::uuid FOR SHARE`;

    if (!rows[0]) {
      throw new BadRequestException('aiConfigurationId: Cấu hình AI không tồn tại.');
    }

    if (!rows[0].isActive) {
      throw new ConflictException('aiConfigurationId: Cấu hình AI đã ngừng dùng. Hãy chọn cấu hình khác.');
    }
  }

  /** Publish a new immutable version. The template row lock serializes the version counter. */
  async publishVersion(adminId: string, templateId: string, dto: PublishVersionDto) {
    await this.transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ purpose: string; isActive: boolean }[]>`
        SELECT muc_dich AS purpose, con_hieu_luc AS "isActive" FROM prompt_template WHERE id = ${templateId}::uuid FOR UPDATE`;
      const template = rows[0];

      if (!template) {
        throw new NotFoundException('Mẫu prompt không còn tồn tại. Vui lòng trở về danh sách.');
      }

      if (!template.isActive) {
        throw new ConflictException('Mẫu đã ngừng dùng. Hãy bật lại mẫu trước khi phát hành phiên bản mới.');
      }

      if (!isPromptPurpose(template.purpose)) {
        throw new InternalServerErrorException('Mẫu có mục đích không hợp lệ.');
      }

      const issues = checkPromptContent(template.purpose, dto.content);

      if (issues.length) {
        throw new BadRequestException(issues);
      }

      await this.requireActiveConfiguration(tx, dto.aiConfigurationId);

      const last = await tx.promptVersion.aggregate({ where: { promptTemplateId: templateId }, _max: { versionNumber: true } });

      await tx.promptVersion.create({
        data: {
          promptTemplateId: templateId,
          versionNumber: (last._max.versionNumber ?? 0) + 1,
          aiConfigurationId: dto.aiConfigurationId,
          content: dto.content,
          adminId,
        },
      });
    });

    return this.get(templateId);
  }

  async setTemplateStatus(id: string, dto: TemplateStatusDto) {
    await this.transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ purpose: string; isActive: boolean }[]>`
        SELECT muc_dich AS purpose, con_hieu_luc AS "isActive" FROM prompt_template WHERE id = ${id}::uuid FOR UPDATE`;
      const template = rows[0];

      if (!template) {
        throw new NotFoundException('Mẫu prompt không còn tồn tại. Vui lòng trở về danh sách.');
      }

      if (template.isActive === dto.isActive) {
        return;
      }

      if (!dto.isActive && isPromptPurpose(template.purpose) && REQUIRED_PURPOSES.includes(template.purpose)) {
        // Two templates of one purpose deactivated at once must not both pass the check.
        await tx.$queryRaw`SELECT 1 AS locked FROM (SELECT pg_advisory_xact_lock(hashtext(${`prompt-purpose:${template.purpose}`}))) AS serialized`;

        const others = await tx.promptTemplate.count({
          where: { purpose: template.purpose, isActive: true, id: { not: id }, versions: { some: {} } },
        });

        if (others === 0) {
          throw new ConflictException(
            `Đây là mẫu còn hiệu lực duy nhất cho mục đích ${template.purpose}, cần cho chức năng đang chạy. Hãy phát hành mẫu khác cho mục đích này trước.`,
          );
        }
      }

      await tx.promptTemplate.update({ where: { id }, data: { isActive: dto.isActive } });
    });

    return this.get(id);
  }

  /** Render with sample data. Never calls the AI. */
  preview(dto: PreviewDto) {
    if (!isPromptPurpose(dto.purpose)) {
      throw new BadRequestException('purpose: Mục đích không hợp lệ.');
    }

    const { rendered, variables } = renderPrompt(dto.content, dto.purpose);

    return { rendered, variables, problems: dto.content.trim() ? checkPromptContent(dto.purpose, dto.content) : [] };
  }

  async listConfigurations() {
    const rows = await this.prisma.aiConfiguration.findMany({
      orderBy: [{ isActive: 'desc' }, { providerName: 'asc' }, { modelName: 'asc' }, { id: 'asc' }],
      include: { _count: { select: { promptVersions: true } } },
    });

    return rows.map(({ _count, ...row }) => ({ ...row, usedByVersions: _count.promptVersions }));
  }

  async createConfiguration(dto: CreateConfigurationDto) {
    const problems: string[] = [];
    const serialized = JSON.stringify({ providerName: dto.providerName, modelName: dto.modelName, parameters: dto.parameters });

    if (SECRET_PATTERN.test(serialized)) {
      problems.push('parameters: Cấu hình không được chứa khóa API hay thông tin xác thực. Khóa nằm ở biến môi trường của máy chủ.');
    }

    for (const key of RESERVED_PARAMETERS) {
      if (key in dto.parameters) {
        problems.push(`parameters: Không đặt "${key}" trong tham số; hệ thống tự điền.`);
      }
    }

    if (serialized.length > 8000) {
      problems.push('parameters: Tham số quá dài (tối đa 8.000 ký tự).');
    }

    if (problems.length) {
      throw new BadRequestException(problems);
    }

    // A configuration is create-only: there is no update path, so versions never change behind the admin's back.
    return this.transaction((tx) =>
      tx.aiConfiguration.create({
        data: { providerName: dto.providerName, modelName: dto.modelName, parameters: dto.parameters as Prisma.InputJsonObject },
      }),
    );
  }

  async setConfigurationStatus(id: string, dto: ConfigurationStatusDto) {
    return this.transaction(async (tx) => {
      const existing = await tx.aiConfiguration.findUnique({ where: { id }, select: { id: true } });

      if (!existing) {
        throw new NotFoundException('Cấu hình AI không còn tồn tại.');
      }

      // Turning a configuration off would leave an active prompt with no version the AI can run on.
      if (!dto.isActive) {
        const templates = await tx.promptTemplate.findMany({
          where: { isActive: true, versions: { some: { aiConfigurationId: id } } },
          select: { id: true, name: true },
        });
        const stranded: string[] = [];

        for (const template of templates) {
          const others = await tx.promptVersion.count({
            where: { promptTemplateId: template.id, aiConfigurationId: { not: id }, aiConfiguration: { isActive: true } },
          });

          if (others === 0) {
            stranded.push(template.name);
          }
        }

        if (stranded.length > 0) {
          throw new ConflictException(
            `Không thể tắt cấu hình này: ${stranded.length} prompt đang hiệu lực chỉ chạy trên nó (${stranded.slice(0, 2).join(', ')}${stranded.length > 2 ? ', ...' : ''}). Hãy phát hành phiên bản prompt dùng cấu hình khác trước.`,
          );
        }
      }

      return tx.aiConfiguration.update({ where: { id }, data: { isActive: dto.isActive } });
    });
  }
}
