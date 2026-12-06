-- E-mail verification for self-registration. Every existing account is treated as verified: ADD COLUMN evaluates the
-- default for each existing row. New rows that do not mention the column are also verified (seed, admin, Google, tests);
-- only the registration flow inserts NULL explicitly and must confirm a 6-digit code first.
ALTER TABLE "tai_khoan" ADD COLUMN "email_xac_minh_at" TIMESTAMPTZ(6) DEFAULT clock_timestamp();

-- Operational table: only a SHA-256 bound to the account is stored, never the code itself.
CREATE TABLE "ma_xac_minh_email" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tai_khoan_id" UUID NOT NULL,
    "code_hash" CHAR(64) NOT NULL,
    "het_han_at" TIMESTAMPTZ(6) NOT NULL,
    "da_dung_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_ma_xac_minh_email" PRIMARY KEY ("id"),
    CONSTRAINT "uq_ma_xac_minh_email_1" UNIQUE ("code_hash"),
    CONSTRAINT "fk_ma_xac_minh_email_tai_khoan" FOREIGN KEY ("tai_khoan_id") REFERENCES "tai_khoan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);

CREATE INDEX "ix_ma_xac_minh_email_tai_khoan_id" ON "ma_xac_minh_email"("tai_khoan_id");
