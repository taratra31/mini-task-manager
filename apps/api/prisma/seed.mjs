import { PrismaClient } from '@prisma/client';

/**
 * Seeds the read-only team members used by the assignment form and the
 * "filter by assignee" feature. Idempotent: safe to run on every setup.
 *
 * Plain ESM on purpose (no TypeScript loader needed), so the script runs on
 * every Node version supported by the monorepo.
 *
 * No task is seeded on purpose, so the empty state of the board stays visible.
 */

const prisma = new PrismaClient();

const USERS = [
  { name: 'Alice Martin', email: 'alice.martin@example.com' },
  { name: 'Bob Durand', email: 'bob.durand@example.com' },
  { name: 'Chloé Bernard', email: 'chloe.bernard@example.com' },
];

try {
  for (const user of USERS) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: { name: user.name },
      create: user,
    });
  }

  console.log(`Seed completed: ${USERS.length} users available.`);
} finally {
  await prisma.$disconnect();
}
