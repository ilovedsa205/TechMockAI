#!/usr/bin/env bash
# Khôi phục bản sao lưu tạo bởi backup-db.sh vào MỘT CƠ SỞ DỮ LIỆU TRỐNG hoặc dùng để thử.
# Dùng: POSTGRES_USER=... POSTGRES_DB=... ./restore-db.sh <tệp.dump>
# Lệnh xóa và tạo lại đối tượng (--clean --if-exists): chỉ chạy khi chắc chắn muốn ghi đè dữ liệu hiện có.
set -euo pipefail

: "${POSTGRES_USER:?Cần đặt POSTGRES_USER}"
: "${POSTGRES_DB:?Cần đặt POSTGRES_DB}"

FILE="${1:?Cần đường dẫn tệp .dump}"
COMPOSE_FILE="${COMPOSE_FILE:-$(dirname "$0")/../docker/compose.yaml}"

[ -f "$FILE" ] || { echo "Không thấy tệp: $FILE" >&2; exit 1; }

read -r -p "Ghi đè dữ liệu của '$POSTGRES_DB' bằng $FILE? Gõ 'yes' để tiếp tục: " answer
[ "$answer" = "yes" ] || { echo "Đã hủy."; exit 1; }

docker compose -f "$COMPOSE_FILE" exec -T postgres pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner < "$FILE"

echo "Đã khôi phục từ $FILE. Kiểm tra: đăng nhập và mở một báo cáo cũ."
