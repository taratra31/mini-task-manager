import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DEFAULT_TASK_PRIORITY, DEFAULT_TASK_STATUS, type Task } from '@kanban/shared';
import type { Prisma } from '@prisma/client';
import { toTaskDto } from '../../common/mappers/task.mapper.js';
import { isPrismaError } from '../../common/prisma/prisma-error.util.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { QueryTasksDto } from './dto/query-tasks.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';

const TASK_INCLUDE = { assignee: true } satisfies Prisma.TaskInclude;

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filters: QueryTasksDto): Promise<Task[]> {
    const search = filters.search?.trim();

    const tasks = await this.prisma.task.findMany({
      where: {
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
        ...(search ? { title: { contains: search } } : {}),
      },
      include: TASK_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });

    return tasks.map(toTaskDto);
  }

  async findOne(id: string): Promise<Task> {
    const task = await this.prisma.task.findUnique({
      where: { id },
      include: TASK_INCLUDE,
    });

    if (!task) {
      throw new NotFoundException(`Task ${id} not found`);
    }

    return toTaskDto(task);
  }

  async create(dto: CreateTaskDto): Promise<Task> {
    await this.assertAssigneeExists(dto.assigneeId);

    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description ?? null,
        status: dto.status ?? DEFAULT_TASK_STATUS,
        priority: dto.priority ?? DEFAULT_TASK_PRIORITY,
        assigneeId: dto.assigneeId ?? null,
      },
      include: TASK_INCLUDE,
    });

    return toTaskDto(task);
  }

  async update(id: string, dto: UpdateTaskDto): Promise<Task> {
    if (!Object.values(dto).some((value) => value !== undefined)) {
      throw new BadRequestException('At least one field must be provided');
    }

    await this.assertAssigneeExists(dto.assigneeId);

    try {
      const task = await this.prisma.task.update({
        where: { id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
          ...(dto.assigneeId !== undefined ? { assigneeId: dto.assigneeId } : {}),
        },
        include: TASK_INCLUDE,
      });

      return toTaskDto(task);
    } catch (error) {
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Task ${id} not found`);
      }
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      await this.prisma.task.delete({ where: { id } });
    } catch (error) {
      if (isPrismaError(error, 'P2025')) {
        throw new NotFoundException(`Task ${id} not found`);
      }
      throw error;
    }
  }

  /** A bad `assigneeId` is a body error (400), not a missing task (404). */
  private async assertAssigneeExists(assigneeId: string | null | undefined): Promise<void> {
    if (!assigneeId) {
      return;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: assigneeId },
      select: { id: true },
    });

    if (!user) {
      throw new BadRequestException(`Assignee ${assigneeId} does not exist`);
    }
  }
}
