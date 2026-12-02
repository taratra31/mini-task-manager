import { Prisma } from '@prisma/client';

/**
 * Narrows Prisma errors without leaking Prisma-specific handling into every
 * service catch block.
 */
export function isPrismaError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}
