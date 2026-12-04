# Sao lưu và khôi phục

Dữ liệu của TechMock AI nằm ở hai nơi, cả hai cần sao lưu:

| Dữ liệu | Vị trí | Cách sao lưu |
|---|---|---|
| Cơ sở dữ liệu (tài khoản, phiên, báo cáo, bài toán, prompt) | Volume Docker `techmockai_postgres_data` | `infra/scripts/backup-db.sh` (pg_dump định dạng custom) |
| Tệp CV người dùng tải lên | `CV_STORAGE_DIR` (mặc định `apps/api/storage/resumes`) | Sao chép thư mục này cùng lúc với bản dump |

## Sao lưu

```bash
export POSTGRES_USER=... POSTGRES_DB=...   # cùng giá trị trong .env của Docker Compose
infra/scripts/backup-db.sh /duong/dan/backups
```

Mỗi lần chạy tạo `techmock-YYYYmmdd-HHMMSS.dump` và xóa bản cũ hơn `KEEP_DAYS` ngày (mặc định 14). Lên lịch hằng ngày bằng cron, ví dụ `15 2 * * * cd /srv/techmock && infra/scripts/backup-db.sh /srv/backups`. Nên chép bản dump sang máy khác; bản nằm cùng ổ đĩa với dữ liệu không bảo vệ khi hỏng ổ.

## Khôi phục

```bash
infra/scripts/restore-db.sh /duong/dan/backups/techmock-20260101-021500.dump
```

Script hỏi xác nhận rồi chạy `pg_restore --clean --if-exists`: **ghi đè** dữ liệu hiện có. Sau khi khôi phục: khởi động lại API, đăng nhập, mở một báo cáo cũ và một CV để kiểm tra. Nên diễn tập khôi phục trên một database thử (đổi `POSTGRES_DB`) trước khi cần dùng thật.

## Chưa có

- Chưa có sao lưu liên tục (WAL/PITR): mức mất dữ liệu tối đa bằng khoảng cách giữa hai lần sao lưu.
- Script chưa được chạy trên môi trường sản xuất; đã viết cho đúng cú pháp `docker compose exec` + `pg_dump`/`pg_restore` của PostgreSQL 18.
