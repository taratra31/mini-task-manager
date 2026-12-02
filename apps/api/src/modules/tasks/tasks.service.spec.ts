import { BadRequestException, NotFoundException } from '@nestjs/common';
import { jest } from '@jest/globals';
import { Test } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { QueryTasksDto } from './dto/query-tasks.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js';

const TASK_ID = '8f0c2b1e-6a4d-4b8e-9f0e-1c2d3e4f5a6b';
const USER_ID = '2d7a9c3e-1b5f-4a6d-8c9e-0f1a2b3c4d5e';
const MISSING_ID = '00000000-0000-4000-8000-000000000000';

const DATE = new Date('2026-12-01T10:00:00.000Z');

const assigneeRecord = {
  id: USER_ID,
  name: 'Alice Martin',
  email: 'alice.martin@example.com',
  createdAt: DATE,
  updatedAt: DATE,
};

const taskRecord = {
  id: TASK_ID,
  title: 'Write the tests',
  description: null,
  status: 'TODO',
  priority: 'MEDIUM',
  assigneeId: null,
  assignee: null,
  createdAt: DATE,
  updatedAt: DATE,
};

const prisma = {
  task: {
    findMany: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    create: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    update: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    delete: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
  user: {
    findUnique: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  },
};

function notFoundError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Record to update not found.', {
    code: 'P2025',
    clientVersion: '6.19.3',
    meta: { modelName: 'Task' },
  });
}

describe('TasksService', () => {
  let service: TasksService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [TasksService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = moduleRef.get(TasksService);
  });

  describe('create', () => {
    it('applies the documented defaults and returns a serialised task', async () => {
      prisma.task.create.mockResolvedValue(taskRecord);

      const result = await service.create({ title: 'Write the tests' } satisfies CreateTaskDto);

      expect(prisma.task.create).toHaveBeenCalledWith({
        data: {
          title: 'Write the tests',
          description: null,
          status: 'TODO',
          priority: 'MEDIUM',
          assigneeId: null,
        },
        include: { assignee: true },
      });
      expect(result).toMatchObject({
        id: TASK_ID,
        status: 'TODO',
        priority: 'MEDIUM',
        assigneeId: null,
        assignee: null,
        createdAt: DATE.toISOString(),
      });
    });

    it('keeps a valid assignee', async () => {
      prisma.user.findUnique.mockResolvedValue({ id: USER_ID });
      prisma.task.create.mockResolvedValue({
        ...taskRecord,
        assigneeId: USER_ID,
        assignee: assigneeRecord,
      });

      const result = await service.create({
        title: 'Assigned task',
        assigneeId: USER_ID,
      } satisfies CreateTaskDto);

      expect(prisma.task.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ assigneeId: USER_ID }),
        }),
      );
      expect(result.assignee).toMatchObject({ id: USER_ID, name: 'Alice Martin' });
    });

    it('rejects an unknown assignee with a 400 and does not create the task', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.create({ title: 'Orphan task', assigneeId: MISSING_ID } satisfies CreateTaskDto),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(prisma.task.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('forwards status, assignee and trimmed search filters to Prisma', async () => {
      prisma.task.findMany.mockResolvedValue([taskRecord]);

      const filters: QueryTasksDto = {
        status: 'TODO',
        assigneeId: USER_ID,
        search: '  tests ',
      };

      const result = await service.findAll(filters);

      expect(prisma.task.findMany).toHaveBeenCalledWith({
        where: {
          status: 'TODO',
          assigneeId: USER_ID,
          title: { contains: 'tests' },
        },
        include: { assignee: true },
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toHaveLength(1);
    });

    it('uses an empty where clause when no filter is provided', async () => {
      prisma.task.findMany.mockResolvedValue([]);

      await service.findAll({});

      expect(prisma.task.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
    });
  });

  describe('update', () => {
    it('rejects an empty payload before hitting the database', async () => {
      await expect(service.update(TASK_ID, {})).rejects.toBeInstanceOf(BadRequestException);

      expect(prisma.task.update).not.toHaveBeenCalled();
    });

    it('unassigns a task when assigneeId is explicitly null', async () => {
      prisma.task.update.mockResolvedValue(taskRecord);

      const payload: UpdateTaskDto = { assigneeId: null };
      await service.update(TASK_ID, payload);

      expect(prisma.user.findUnique).not.toHaveBeenCalled();
      expect(prisma.task.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { assigneeId: null } }),
      );
    });

    it('maps a Prisma P2025 error to a 404', async () => {
      prisma.task.update.mockRejectedValue(notFoundError());

      await expect(service.update(MISSING_ID, { status: 'DONE' })).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('findOne / remove', () => {
    it('throws a 404 when the task does not exist', async () => {
      prisma.task.findUnique.mockResolvedValue(null);

      await expect(service.findOne(MISSING_ID)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('maps a P2025 error on delete to a 404', async () => {
      prisma.task.delete.mockRejectedValue(notFoundError());

      await expect(service.remove(MISSING_ID)).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
