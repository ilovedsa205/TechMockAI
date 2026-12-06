-- Learning material for the problem bank: progressive hints, the idea of the solution, sample solutions per language,
-- and a short description of what each hidden test checks (shown when a candidate fails it; it never reveals the data).
ALTER TABLE "bai_toan" ADD COLUMN "goi_y" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "bai_toan" ADD COLUMN "huong_giai" TEXT;
ALTER TABLE "test_case" ADD COLUMN "nhan" VARCHAR(200);

CREATE TABLE "loi_giai_mau" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "bai_toan_id" UUID NOT NULL,
    "ngon_ngu" VARCHAR(40) NOT NULL,
    "ma_nguon" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_loi_giai_mau" PRIMARY KEY ("id"),
    CONSTRAINT "ck_loi_giai_mau_noi_dung" CHECK (btrim("ma_nguon") <> '')
);

CREATE UNIQUE INDEX "uq_loi_giai_mau_1" ON "loi_giai_mau"("bai_toan_id", "ngon_ngu");

ALTER TABLE "loi_giai_mau" ADD CONSTRAINT "loi_giai_mau_bai_toan_id_fkey"
    FOREIGN KEY ("bai_toan_id") REFERENCES "bai_toan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
