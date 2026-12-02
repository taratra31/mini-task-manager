import { Injectable } from '@nestjs/common';
import type { User } from '@kanban/shared';
import { toUserDto } from '../../common/mappers/user.mapper.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<User[]> {
    const users = await this.prisma.user.findMany({ orderBy: { name: 'asc' } });
    return users.map(toUserDto);
  }
}
