import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export const ORDER_STATUSES = ['PENDING', 'PAID', 'CANCELLED'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_DECISIONS = ['APPROVE', 'DECLINE'] as const;
export type PaymentDecision = (typeof PAYMENT_DECISIONS)[number];

export class CreateOrderDto {
  @IsUUID()
  planId!: string;
}

/** What the simulated bank app reports after the QR is scanned. */
export class ConfirmPaymentDto {
  @IsIn(PAYMENT_DECISIONS)
  decision!: PaymentDecision;
}

export class ListOrdersDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(200)
  q?: string;

  @IsOptional()
  @IsIn(ORDER_STATUSES)
  status?: OrderStatus;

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
