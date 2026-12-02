import { TASK_PRIORITIES, TASK_STATUSES, type TaskPriority, type TaskStatus } from '@kanban/shared';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { trimOptionalString, trimString } from '../../../common/validation/transforms.js';

/**
 * Partial update: every field is optional, but the service rejects an empty
 * payload with a 400 so `PATCH` never behaves like a silent no-op.
 */
export class UpdateTaskDto {
  @IsOptional()
  @Transform(({ value }) => trimString(value))
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  title?: string;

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

  /** `null` unassigns the task; an absent field leaves the assignee unchanged. */
  @IsOptional()
  @IsUUID()
  assigneeId?: string | null;
}
