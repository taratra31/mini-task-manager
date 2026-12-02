import type { User } from '@kanban/shared';
import type { User as UserEntity } from '@prisma/client';

export function toUserDto(user: UserEntity): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
