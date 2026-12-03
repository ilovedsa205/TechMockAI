-- Operational table for "forgot password" (UC32 alternative flow). Only the hash of the one-time token is stored.
CREATE TABLE "ma_dat_lai_mat_khau" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tai_khoan_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "het_han_at" TIMESTAMPTZ(6) NOT NULL,
    "da_dung_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_ma_dat_lai_mat_khau" PRIMARY KEY ("id"),
    CONSTRAINT "uq_ma_dat_lai_mat_khau_1" UNIQUE ("token_hash"),
    CONSTRAINT "fk_ma_dat_lai_mat_khau_tai_khoan" FOREIGN KEY ("tai_khoan_id") REFERENCES "tai_khoan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);

CREATE INDEX "ix_ma_dat_lai_mat_khau_tai_khoan_id" ON "ma_dat_lai_mat_khau"("tai_khoan_id");
