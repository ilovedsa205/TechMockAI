# TechMock AI API

Backend NestJS 12, TypeScript ESM, Prisma 7 và PostgreSQL. Xem [README gốc](../../README.md) để cấu hình đầy đủ web/API/database và phạm vi triển khai so với báo cáo Word.

## Thiết lập

Yêu cầu Node.js 24.x, pnpm 12.18.0 và PostgreSQL. Từ thư mục gốc workspace:

1. Chạy `pnpm install`.
2. Sao chép `infra/docker/.env.example` thành `infra/docker/.env`, `apps/api/.env.example` thành `apps/api/.env` nếu chưa có.
3. Đặt mật khẩu database riêng; `DATABASE_URL` của API phải khớp `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` của Compose. Kết nối từ host qua `127.0.0.1:5433`; percent-encode ký tự đặc biệt trong mật khẩu URL.
4. Đặt `SEED_ADMIN_EMAIL` và `SEED_ADMIN_PASSWORD` riêng (tối thiểu 8 ký tự, nên dùng mật khẩu mạnh). Không commit `.env` hoặc dùng giá trị mẫu.

```bash
pnpm db:up
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm dev:api
```

API mặc định: http://localhost:3001/api/v1. `API_PORT` điều khiển cổng; `FRONTEND_URL` là origin được phép qua CORS (mặc định http://localhost:3000).

## Lệnh trong `apps/api`

| Lệnh | Mục đích |
| --- | --- |
| `pnpm dev` | Chạy Nest ở chế độ watch. |
| `pnpm db:generate` | Sinh Prisma Client từ schema hiện tại. |
| `pnpm db:migrate` | Áp dụng migration có sẵn bằng `prisma migrate deploy`. |
| `pnpm db:seed` | Nạp dữ liệu mẫu và tài khoản quản trị từ biến môi trường. |
| `pnpm typecheck` | Kiểm tra kiểu TypeScript, không xuất mã. |
| `pnpm build` | Biên dịch API. |
| `pnpm test` / `pnpm test:e2e` | Chạy bộ e2e hiện có. |
| `pnpm test:watch` / `pnpm test:cov` / `pnpm test:debug` | Watch, coverage hoặc debug cùng bộ e2e. |

Mọi lệnh database dùng `--config prisma7.config.ts`; cấu hình tải `apps/api/.env` khi chạy trong thư mục ứng dụng. Prisma 7 yêu cầu generate và seed riêng; migration không tự thực hiện hai bước đó.

## Kiểm thử và giới hạn

Hiện chỉ có `test/app.e2e-spec.ts`, chưa có unit test. E2e khởi tạo ứng dụng trong tiến trình kiểm thử, dùng database PostgreSQL thật và tạo/xóa dữ liệu của ca kiểm thử. Cần database đã migrate và Prisma Client đã generate; không dùng database production.

Chưa chạy lại typecheck, build hoặc e2e sau các thay đổi trong đợt này. API đang được phát triển; schema/migration không đồng nghĩa mọi nghiệp vụ trong báo cáo đã hoạt động.
