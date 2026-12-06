// Prisma CLI configuration (Prisma 7).
// Environment variables are loaded from apps/api/.env.

import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',

  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },

  datasource: {
    url: process.env['DATABASE_URL'],
  },
});
