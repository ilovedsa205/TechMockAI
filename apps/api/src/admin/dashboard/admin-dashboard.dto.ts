import { IsOptional, Matches } from 'class-validator';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export class DashboardQueryDto {
  @IsOptional() @Matches(DAY, { message: 'from: Từ ngày không hợp lệ. Dùng định dạng YYYY-MM-DD.' }) from?: string;
  @IsOptional() @Matches(DAY, { message: 'to: Đến ngày không hợp lệ. Dùng định dạng YYYY-MM-DD.' }) to?: string;
}
