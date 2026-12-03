import type { PrismaService } from '../src/prisma/prisma.service.js';

/**
 * Specs reach the AI through the seeded prompts, which are bound to whichever AI configuration the database currently
 * has active (it may be Claude or the built-in engine after `ai:use`). This publishes a newer version of every template
 * bound to the given provider for the duration of a spec; call the returned function to remove it.
 * Use 'openai-compatible' with a fake HTTP server, or 'builtin' for the engine that runs inside the API.
 */
export async function useAiProvider(db: PrismaService, providerName: 'openai-compatible' | 'builtin'): Promise<() => Promise<void>> {
  const admin = await db.adminProfile.findFirstOrThrow({ select: { id: true } });
  const config = await db.aiConfiguration.create({ data: { providerName, modelName: `spec-${Date.now()}`, parameters: {} } });
  const templates = await db.promptTemplate.findMany({ include: { versions: { orderBy: { versionNumber: 'desc' }, take: 1 } } });
  const created: string[] = [];

  for (const template of templates) {
    const latest = template.versions[0];

    if (!latest) continue;

    const version = await db.promptVersion.create({
      data: { promptTemplateId: template.id, versionNumber: latest.versionNumber + 1, aiConfigurationId: config.id, content: latest.content, adminId: admin.id },
    });

    created.push(version.id);
  }

  return async () => {
    await db.promptVersion.deleteMany({ where: { id: { in: created } } });
    await db.aiConfiguration.deleteMany({ where: { id: config.id } });
  };
}
