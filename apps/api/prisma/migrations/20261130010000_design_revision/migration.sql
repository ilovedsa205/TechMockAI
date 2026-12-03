-- TechMockAI | Design revision (report chapter 2, revised 30/11/2026)
-- DEC3 entitlement granter, DEC7 test case retirement, DEC8 single unfinished SAMPLE run,
-- DEC9 feedback idempotency and revision, DEC10 AI draft kind and target problem.

-- ---------------------------------------------------------------------------
-- DEC7: test_case.hoat_dong (retire instead of delete once results reference the row)
-- ---------------------------------------------------------------------------
ALTER TABLE "test_case" ADD COLUMN "hoat_dong" boolean NOT NULL DEFAULT true;

DROP INDEX "uq_test_case_1";
CREATE UNIQUE INDEX "uq_test_case_1" ON "test_case" ("bai_toan_id", "thu_tu") WHERE "hoat_dong";
CREATE INDEX "ix_test_case_bai_toan_id_hoat_dong" ON "test_case" ("bai_toan_id") WHERE "hoat_dong";

-- A PUBLISHED problem always keeps at least one active SAMPLE test (checked at COMMIT).
CREATE FUNCTION fn_bai_toan_mau_toi_thieu() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE pid uuid; st text;
BEGIN
  IF TG_TABLE_NAME = 'test_case' THEN
    pid := COALESCE(NEW."bai_toan_id", OLD."bai_toan_id");
  ELSE
    pid := NEW."id";
  END IF;
  SELECT "trang_thai" INTO st FROM "bai_toan" WHERE "id" = pid;
  IF st = 'PUBLISHED' AND NOT EXISTS (
    SELECT 1 FROM "test_case" WHERE "bai_toan_id" = pid AND "loai" = 'SAMPLE' AND "hoat_dong"
  ) THEN
    RAISE EXCEPTION 'Bài toán Công khai phải còn ít nhất một Test Case mẫu đang hoạt động' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_test_case_mau_toi_thieu AFTER INSERT OR UPDATE OR DELETE ON "test_case"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_bai_toan_mau_toi_thieu();
CREATE CONSTRAINT TRIGGER trg_bai_toan_mau_toi_thieu AFTER INSERT OR UPDATE OF "trang_thai" ON "bai_toan"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW."trang_thai" = 'PUBLISHED')
  EXECUTE FUNCTION fn_bai_toan_mau_toi_thieu();

-- A new test snapshot may only use an active test (old snapshots keep their rows).
CREATE OR REPLACE FUNCTION fn_test_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE run record; t record;
BEGIN
  SELECT r."muc_dich", r."trang_thai", c."bai_toan_id" INTO run
    FROM "ket_qua_chay_code" r JOIN "cau_hoi_phien" c ON c."id" = r."cau_hoi_id" WHERE r."id" = NEW."ket_qua_chay_id";
  IF run."trang_thai" NOT IN ('QUEUED', 'RUNNING') THEN
    RAISE EXCEPTION 'Chỉ thêm kết quả test khi lần chạy chưa kết thúc' USING ERRCODE = '23000';
  END IF;

  SELECT "bai_toan_id", "loai", "hoat_dong" INTO t FROM "test_case" WHERE "id" = NEW."test_case_id";
  IF t."bai_toan_id" IS DISTINCT FROM run."bai_toan_id" THEN
    RAISE EXCEPTION 'Test case phải thuộc bài toán của câu hỏi' USING ERRCODE = '23000';
  END IF;
  IF NOT t."hoat_dong" THEN
    RAISE EXCEPTION 'Test Case đã ngừng dùng không được chọn cho lần chạy mới' USING ERRCODE = '23000';
  END IF;
  IF run."muc_dich" = 'SAMPLE' AND t."loai" <> 'SAMPLE' THEN
    RAISE EXCEPTION 'Lần chạy thử không được dùng Test Case ẩn' USING ERRCODE = '23000';
  END IF;
  IF NEW."loai_snapshot" IS DISTINCT FROM t."loai" THEN
    RAISE EXCEPTION 'Loại Test Case đã chụp phải khớp Test Case gốc' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;

-- ---------------------------------------------------------------------------
-- DEC8: at most one unfinished SAMPLE run per question
-- ---------------------------------------------------------------------------
CREATE UNIQUE INDEX "uq_ket_qua_chay_code_sample_dang_cho" ON "ket_qua_chay_code" ("cau_hoi_id")
  WHERE "muc_dich" = 'SAMPLE' AND "trang_thai" IN ('QUEUED', 'RUNNING');

-- ---------------------------------------------------------------------------
-- DEC3: who granted an entitlement period (NULL = automatic grant at registration)
-- ---------------------------------------------------------------------------
ALTER TABLE "quyen_su_dung_goi" ADD COLUMN "cap_boi_id" uuid;
ALTER TABLE "quyen_su_dung_goi" ADD CONSTRAINT "quyen_su_dung_goi_cap_boi_id_fkey"
  FOREIGN KEY ("cap_boi_id") REFERENCES "ho_so_quan_tri" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
CREATE INDEX "ix_quyen_su_dung_goi_cap_boi_id" ON "quyen_su_dung_goi" ("cap_boi_id");

-- ---------------------------------------------------------------------------
-- DEC9: feedback idempotency key and revision counter
-- ---------------------------------------------------------------------------
ALTER TABLE "phan_hoi" ADD COLUMN "request_key" uuid;
UPDATE "phan_hoi" SET "request_key" = gen_random_uuid() WHERE "request_key" IS NULL;
ALTER TABLE "phan_hoi" ALTER COLUMN "request_key" SET NOT NULL;
ALTER TABLE "phan_hoi" ADD COLUMN "phien_ban" integer NOT NULL DEFAULT 1;
ALTER TABLE "phan_hoi" ADD CONSTRAINT "ck_phan_hoi_phien_ban_positive" CHECK ("phien_ban" > 0);
CREATE UNIQUE INDEX "uq_phan_hoi_1" ON "phan_hoi" ("nguoi_dung_id", "request_key");

-- ---------------------------------------------------------------------------
-- DEC10: AI draft kind and the input target problem (separate from the output problem)
-- ---------------------------------------------------------------------------
ALTER TABLE "ban_nhap_ai" ADD COLUMN "loai" varchar(9) NOT NULL DEFAULT 'PROBLEM';
ALTER TABLE "ban_nhap_ai" ADD COLUMN "bai_toan_dich_id" uuid;
ALTER TABLE "ban_nhap_ai" ADD CONSTRAINT "ban_nhap_ai_bai_toan_dich_id_fkey"
  FOREIGN KEY ("bai_toan_dich_id") REFERENCES "bai_toan" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
CREATE INDEX "ix_ban_nhap_ai_bai_toan_dich_id" ON "ban_nhap_ai" ("bai_toan_dich_id");

-- Backfill drafts created before this revision from the request JSON (kind / problemId).
UPDATE "ban_nhap_ai" SET "loai" = 'TEST_CASE',
       "bai_toan_dich_id" = COALESCE("bai_toan_id", NULLIF("yeu_cau"::jsonb ->> 'problemId', '')::uuid),
       "bai_toan_id" = NULL
 WHERE "yeu_cau" LIKE '{%' AND "yeu_cau"::jsonb ->> 'kind' = 'TESTCASES';

ALTER TABLE "ban_nhap_ai" DROP CONSTRAINT "ck_ban_nhap_ai_review_state";
ALTER TABLE "ban_nhap_ai"
  ADD CONSTRAINT "ck_ban_nhap_ai_loai" CHECK ("loai" IN ('PROBLEM', 'TEST_CASE')),
  ADD CONSTRAINT "ck_ban_nhap_ai_dich" CHECK (("loai" = 'TEST_CASE') = ("bai_toan_dich_id" IS NOT NULL)),
  ADD CONSTRAINT "ck_ban_nhap_ai_review_state" CHECK (
    ("trang_thai" = 'APPROVED' AND "duyet_at" IS NOT NULL
       AND (("loai" = 'PROBLEM' AND "bai_toan_id" IS NOT NULL) OR ("loai" = 'TEST_CASE' AND "bai_toan_id" IS NULL)))
    OR ("trang_thai" = 'REJECTED' AND "bai_toan_id" IS NULL AND "duyet_at" IS NOT NULL)
    OR ("trang_thai" IN ('PENDING', 'READY', 'FAILED') AND "bai_toan_id" IS NULL AND "duyet_at" IS NULL)
  );
