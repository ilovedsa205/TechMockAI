import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../src/generated/prisma/client.js';

/**
 * Switch the whole system to another AI model without touching the code:
 *   pnpm --filter api ai:use anthropic claude-sonnet-5-5          (current models think adaptively; temperature is rejected)
 *   pnpm --filter api ai:use anthropic claude-sonnet-4-5 --thinking=3000   (older models: manual thinking budget)
 *   pnpm --filter api ai:use openai-compatible gpt-4o-mini
 * It creates an AI configuration, republishes the latest version of every prompt template bound to it
 * and deactivates the other configurations. Prompt text and past results are untouched (versions are immutable).
 * The key stays in the environment (AI_API_KEY), never in the database.
 */
const [provider, model, ...flags] = process.argv.slice(2);

if (!provider || !model) {
  throw new Error('Cách dùng: ai:use <anthropic|openai-compatible|tên khác> <tên mô hình> [--thinking=ngân_sách_token] [--max-tokens=n]');
}

const flag = (name: string) => flags.find((item) => item.startsWith(`--${name}=`))?.split('=')[1];
const thinking = Number(flag('thinking') ?? 0);
const maxTokens = Number(flag('max-tokens') ?? 0);

if (thinking && provider.toLowerCase() !== 'anthropic') {
  throw new Error('--thinking chỉ dùng với nhà cung cấp anthropic.');
}

if (thinking && thinking < 1024) {
  throw new Error('Ngân sách suy luận tối thiểu là 1024 token.');
}

const parameters =
  provider.toLowerCase() === 'anthropic'
    ? { ...(maxTokens ? { max_tokens: maxTokens } : {}), ...(thinking ? { thinking: { type: 'enabled', budget_tokens: thinking } } : {}) }
    : provider.toLowerCase() === 'builtin'
      ? {}
      : { temperature: 0.4 };

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }) });

try {
  const adminEmail = (process.env['SEED_ADMIN_EMAIL'] ?? 'admin@techmock.local').trim().toLowerCase();
  const admin = await prisma.adminProfile.findFirstOrThrow({ where: { account: { email: adminEmail } }, select: { id: true } });

  const created = await prisma.$transaction(async (tx) => {
    const config = await tx.aiConfiguration.create({ data: { providerName: provider, modelName: model, parameters } });
    const templates = await tx.promptTemplate.findMany({ include: { versions: { orderBy: { versionNumber: 'desc' }, take: 1 } } });

    for (const template of templates) {
      const latest = template.versions[0];

      if (!latest) continue;

      await tx.promptVersion.create({
        data: { promptTemplateId: template.id, versionNumber: latest.versionNumber + 1, aiConfigurationId: config.id, content: latest.content, adminId: admin.id },
      });
    }

    await tx.aiConfiguration.updateMany({ where: { id: { not: config.id }, isActive: true }, data: { isActive: false } });

    return { config, templates: templates.length };
  });

  console.log(`Đã chuyển sang ${provider} / ${model} (${created.templates} mẫu prompt). Tham số: ${JSON.stringify(parameters)}.`);
  console.log(
    provider.toLowerCase() === 'builtin'
      ? 'Bộ tích hợp không cần khóa hay mạng: khởi động lại API là dùng được.'
      : provider.toLowerCase() === 'anthropic'
        ? 'Đặt AI_API_KEY trong apps/api/.env (khóa tạo ở platform.claude.com/settings/keys) rồi khởi động lại API.'
        : 'Đặt AI_BASE_URL và AI_API_KEY (nếu cần) trong apps/api/.env rồi khởi động lại API.',
  );
} finally {
  await prisma.$disconnect();
}
