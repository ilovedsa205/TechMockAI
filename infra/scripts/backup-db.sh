#!/usr/bin/env bash
# Sao lưu cơ sở dữ liệu PostgreSQL của TechMock AI (container "postgres" trong infra/docker/compose.yaml).
# Dùng: POSTGRES_USER=... POSTGRES_DB=... ./backup-db.sh [thư_mục_đích]
# Tạo tệp <thư_mục>/techmock-YYYYmmdd-HHMMSS.dump (định dạng custom của pg_dump) và xóa bản cũ hơn KEEP_DAYS ngày (mặc định 14).
set -euo pipefail

: "${POSTGRES_USER:?Cần đặt POSTGRES_USER}"
: "${POSTGRES_DB:?Cần đặt POSTGRES_DB}"

COMPOSE_FILE="${COMPOSE_FILE:-$(dirname "$0")/../docker/compose.yaml}"
DEST="${1:-./backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="$DEST/techmock-$STAMP.dump"

mkdir -p "$DEST"
docker compose -f "$COMPOSE_FILE" exec -T postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner > "$OUT.partial"
mv "$OUT.partial" "$OUT"
find "$DEST" -name 'techmock-*.dump' -mtime +"$KEEP_DAYS" -delete

echo "Đã sao lưu: $OUT ($(wc -c < "$OUT") byte)"
echo "Tệp tải lên (CV) nằm ngoài cơ sở dữ liệu: sao lưu thêm thư mục CV_STORAGE_DIR (mặc định apps/api/storage/resumes)."
