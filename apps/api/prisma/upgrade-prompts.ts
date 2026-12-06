import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../src/generated/prisma/client.js';
import { SENIOR_PROMPTS } from './prompts/senior.js';

/**
 * Publish the senior-engineer prompt texts (prisma/prompts/senior.ts) as new versions of the existing templates:
 *   pnpm --filter api ai:senior
 * Each template keeps the AI configuration of its latest version; versions are immutable, so past results stay tied
 * to the text they used. A template whose latest text already equals the new one is skipped.
 */
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env['DATABASE_URL'] }) });

try {
  const adminEmail = (process.env['SEED_ADMIN_EMAIL'] ?? 'admin@techmock.local').trim().toLowerCase();
  const admin = await prisma.adminProfile.findFirstOrThrow({ where: { account: { email: adminEmail } }, select: { id: true } });

  for (const [purpose, content] of Object.entries(SENIOR_PROMPTS)) {
    const template = await prisma.promptTemplate.findFirst({
      where: { purpose, isActive: true },
      include: { versions: { orderBy: { versionNumber: 'desc' }, take: 1 } },
    });
    const latest = template?.versions[0];

    if (!template || !latest) {
      console.log(`${purpose}: không có mẫu đang hiệu lực, bỏ qua.`);
      continue;
    }

    if (latest.content === content) {
      console.log(`${purpose}: v${latest.versionNumber} đã là bản mới nhất.`);
      continue;
    }

    await prisma.promptVersion.create({
      data: { promptTemplateId: template.id, versionNumber: latest.versionNumber + 1, aiConfigurationId: latest.aiConfigurationId, content, adminId: admin.id },
    });
    console.log(`${purpose}: đã phát hành v${latest.versionNumber + 1}.`);
  }
} finally {
  await prisma.$disconnect();
}
