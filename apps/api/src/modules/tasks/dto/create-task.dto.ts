import { TASK_PRIORITIES, TASK_STATUSES, type TaskPriority, type TaskStatus } from '@kanban/shared';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { trimOptionalString, trimString } from '../../../common/validation/transforms.js';

export class CreateTaskDto {
  @Transform(({ value }) => trimString(value))
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  title!: string;

  @IsOptional()
  @Transform(({ value }) => trimOptionalString(value))
  @IsString()
  @MaxLength(1000)
  description?: string | null;

  @IsOptional()
  @IsIn(TASK_STATUSES)
  status?: TaskStatus;

  @IsOptional()
  @IsIn(TASK_PRIORITIES)
  priority?: TaskPriority;

  /** `null` explicitly means "unassigned"; an absent field also means unassigned. */
  @IsOptional()
  @IsUUID()
  assigneeId?: string | null;
}
