-- Plan purchases (UC33). An order is PENDING until it is paid or cancelled; a PAID order owns exactly one
-- entitlement and an invoice number. Payment is by QR code. The QR is simulated: a payment attempt is confirmed
-- in a simulated bank-app page, so no real money moves and no bank or card data is stored.
CREATE TABLE "don_mua_goi" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nguoi_dung_id" UUID NOT NULL,
    "goi_id" UUID NOT NULL,
    "so_tien" DECIMAL(14,2) NOT NULL,
    "don_vi_tien" CHAR(3) NOT NULL,
    "trang_thai" VARCHAR(9) NOT NULL DEFAULT 'PENDING',
    "so_hoa_don" VARCHAR(30),
    "quyen_goi_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),
    "het_han_at" TIMESTAMPTZ(6) NOT NULL,
    "thanh_toan_at" TIMESTAMPTZ(6),
    "huy_at" TIMESTAMPTZ(6),

    CONSTRAINT "pk_don_mua_goi" PRIMARY KEY ("id"),
    CONSTRAINT "ck_don_mua_goi_trang_thai" CHECK ("trang_thai" IN ('PENDING', 'PAID', 'CANCELLED')),
    CONSTRAINT "ck_don_mua_goi_so_tien" CHECK ("so_tien" > 0),
    CONSTRAINT "ck_don_mua_goi_het_han" CHECK ("het_han_at" > "created_at"),
    CONSTRAINT "ck_don_mua_goi_da_tra" CHECK (
        ("trang_thai" = 'PAID') = ("thanh_toan_at" IS NOT NULL AND "so_hoa_don" IS NOT NULL AND "quyen_goi_id" IS NOT NULL)
    ),
    CONSTRAINT "ck_don_mua_goi_da_huy" CHECK (("trang_thai" = 'CANCELLED') = ("huy_at" IS NOT NULL))
);

CREATE UNIQUE INDEX "uq_don_mua_goi_so_hoa_don" ON "don_mua_goi"("so_hoa_don");
CREATE UNIQUE INDEX "uq_don_mua_goi_quyen_goi_id" ON "don_mua_goi"("quyen_goi_id");
CREATE INDEX "ix_don_mua_goi_nguoi_dung_id" ON "don_mua_goi"("nguoi_dung_id", "created_at" DESC);
CREATE INDEX "ix_don_mua_goi_goi_id" ON "don_mua_goi"("goi_id");
CREATE INDEX "ix_don_mua_goi_trang_thai" ON "don_mua_goi"("trang_thai", "created_at" DESC);

-- At most one unpaid order per user.
CREATE UNIQUE INDEX "uq_don_mua_goi_dang_cho" ON "don_mua_goi"("nguoi_dung_id") WHERE "trang_thai" = 'PENDING';

ALTER TABLE "don_mua_goi" ADD CONSTRAINT "don_mua_goi_nguoi_dung_id_fkey" FOREIGN KEY ("nguoi_dung_id") REFERENCES "ho_so_nguoi_dung"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "don_mua_goi" ADD CONSTRAINT "don_mua_goi_goi_id_fkey" FOREIGN KEY ("goi_id") REFERENCES "goi_dich_vu"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "don_mua_goi" ADD CONSTRAINT "don_mua_goi_quyen_goi_id_fkey" FOREIGN KEY ("quyen_goi_id") REFERENCES "quyen_su_dung_goi"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- One QR payment attempt for an order. INITIATED until confirmed, declined, replaced or lapsed.
CREATE TABLE "giao_dich_thanh_toan" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "don_id" UUID NOT NULL,
    "so_tien" DECIMAL(14,2) NOT NULL,
    "trang_thai" VARCHAR(9) NOT NULL DEFAULT 'INITIATED',
    "ma_giao_dich" VARCHAR(40),
    "ly_do" VARCHAR(200),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),
    "het_han_at" TIMESTAMPTZ(6) NOT NULL,
    "hoan_tat_at" TIMESTAMPTZ(6),

    CONSTRAINT "pk_giao_dich_thanh_toan" PRIMARY KEY ("id"),
    CONSTRAINT "ck_giao_dich_thanh_toan_trang_thai" CHECK ("trang_thai" IN ('INITIATED', 'SUCCEEDED', 'FAILED', 'EXPIRED')),
    CONSTRAINT "ck_giao_dich_thanh_toan_so_tien" CHECK ("so_tien" > 0),
    CONSTRAINT "ck_giao_dich_thanh_toan_het_han" CHECK ("het_han_at" > "created_at"),
    CONSTRAINT "ck_giao_dich_thanh_toan_hoan_tat" CHECK (("trang_thai" = 'INITIATED') = ("hoan_tat_at" IS NULL)),
    CONSTRAINT "ck_giao_dich_thanh_toan_thanh_cong" CHECK (("trang_thai" = 'SUCCEEDED') = ("ma_giao_dich" IS NOT NULL)),
    CONSTRAINT "ck_giao_dich_thanh_toan_that_bai" CHECK ("trang_thai" <> 'FAILED' OR "ly_do" IS NOT NULL)
);

CREATE UNIQUE INDEX "uq_giao_dich_thanh_toan_ma_giao_dich" ON "giao_dich_thanh_toan"("ma_giao_dich");
CREATE INDEX "ix_giao_dich_thanh_toan_don_id" ON "giao_dich_thanh_toan"("don_id", "created_at" DESC);

-- At most one open QR and one successful payment per order.
CREATE UNIQUE INDEX "uq_giao_dich_thanh_toan_dang_cho" ON "giao_dich_thanh_toan"("don_id") WHERE "trang_thai" = 'INITIATED';
CREATE UNIQUE INDEX "uq_giao_dich_thanh_toan_thanh_cong" ON "giao_dich_thanh_toan"("don_id") WHERE "trang_thai" = 'SUCCEEDED';

ALTER TABLE "giao_dich_thanh_toan" ADD CONSTRAINT "giao_dich_thanh_toan_don_id_fkey" FOREIGN KEY ("don_id") REFERENCES "don_mua_goi"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
