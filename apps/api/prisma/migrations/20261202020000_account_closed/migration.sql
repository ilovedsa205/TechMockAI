-- A user can close their own account: it is anonymised and can never sign in again (status CLOSED, set by the application).
ALTER TABLE "tai_khoan" DROP CONSTRAINT "ck_tai_khoan_status";
ALTER TABLE "tai_khoan" ADD CONSTRAINT "ck_tai_khoan_status" CHECK ("trang_thai" IN ('ACTIVE', 'LOCKED', 'CLOSED'));
