import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const ACCOUNT_STATUSES = ['ACTIVE', 'LOCKED'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

/** Statuses the list can filter by; CLOSED is set by the user, never by an admin. */
export const LISTED_ACCOUNT_STATUSES = [...ACCOUNT_STATUSES, 'CLOSED'] as const;

export class ListUsersDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(200)
  q?: string;

  @IsOptional()
  @IsIn(LISTED_ACCOUNT_STATUSES)
  status?: (typeof LISTED_ACCOUNT_STATUSES)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10000)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 20;
}

export class SetUserStatusDto {
  @IsIn(ACCOUNT_STATUSES)
  status!: AccountStatus;
}

export class GrantEntitlementDto {
  @IsUUID()
  planId!: string;
}
