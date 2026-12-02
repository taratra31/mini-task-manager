import { jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

const DATE = new Date('2026-12-01T10:00:00.000Z');

const prisma = {
  user: {
    findMany: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = moduleRef.get(UsersService);
  });

  it('returns users sorted by name with ISO dates', async () => {
    prisma.user.findMany.mockResolvedValue([
      {
        id: '1',
        name: 'Alice Martin',
        email: 'alice.martin@example.com',
        createdAt: DATE,
        updatedAt: DATE,
      },
    ]);

    const users = await service.findAll();

    expect(prisma.user.findMany).toHaveBeenCalledWith({ orderBy: { name: 'asc' } });
    expect(users).toEqual([
      {
        id: '1',
        name: 'Alice Martin',
        email: 'alice.martin@example.com',
        createdAt: DATE.toISOString(),
        updatedAt: DATE.toISOString(),
      },
    ]);
  });
});
