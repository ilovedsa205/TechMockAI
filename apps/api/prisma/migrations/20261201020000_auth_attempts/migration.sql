-- Operational table for the login/register limiter (NFR02). It lives in the database so that
-- several API processes share one counter; it is not part of the business data model.
CREATE TABLE "lan_thu_xac_thuc" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "khoa" VARCHAR(320) NOT NULL,
    "thoi_diem" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_lan_thu_xac_thuc" PRIMARY KEY ("id")
);

CREATE INDEX "ix_lan_thu_xac_thuc_khoa" ON "lan_thu_xac_thuc"("khoa", "thoi_diem");
CREATE INDEX "ix_lan_thu_xac_thuc_thoi_diem" ON "lan_thu_xac_thuc"("thoi_diem");
