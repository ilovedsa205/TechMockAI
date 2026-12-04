-- Curated interview knowledge: questions with key points and a reference answer the AI grades against.
CREATE TABLE "tri_thuc_cau_hoi" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chu_de_id" UUID NOT NULL,
    "do_kho" VARCHAR(6) NOT NULL,
    "cau_hoi" TEXT NOT NULL,
    "y_chinh" TEXT[] NOT NULL,
    "dap_an_tham_chieu" TEXT NOT NULL,
    "loi_thuong_gap" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "con_hieu_luc" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_tri_thuc_cau_hoi" PRIMARY KEY ("id"),
    CONSTRAINT "ck_tri_thuc_do_kho" CHECK ("do_kho" IN ('EASY', 'MEDIUM', 'HARD')),
    CONSTRAINT "ck_tri_thuc_y_chinh" CHECK (cardinality("y_chinh") >= 1),
    CONSTRAINT "ck_tri_thuc_noi_dung" CHECK (btrim("cau_hoi") <> '' AND btrim("dap_an_tham_chieu") <> '')
);

CREATE UNIQUE INDEX "uq_tri_thuc_cau_hoi_1" ON "tri_thuc_cau_hoi"("chu_de_id", "cau_hoi");
CREATE INDEX "ix_tri_thuc_cau_hoi_loc" ON "tri_thuc_cau_hoi"("chu_de_id", "do_kho", "con_hieu_luc");

ALTER TABLE "tri_thuc_cau_hoi" ADD CONSTRAINT "tri_thuc_cau_hoi_chu_de_id_fkey"
    FOREIGN KEY ("chu_de_id") REFERENCES "chu_de"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- A text question may point at the knowledge item it came from; the reference text it was graded against is frozen on the row.
ALTER TABLE "cau_hoi_phien" ADD COLUMN "tri_thuc_id" UUID, ADD COLUMN "tham_chieu_snapshot" TEXT;

CREATE INDEX "ix_cau_hoi_phien_tri_thuc_id" ON "cau_hoi_phien"("tri_thuc_id");

ALTER TABLE "cau_hoi_phien" ADD CONSTRAINT "cau_hoi_phien_tri_thuc_id_fkey"
    FOREIGN KEY ("tri_thuc_id") REFERENCES "tri_thuc_cau_hoi"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
