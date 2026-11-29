-- CreateTable
CREATE TABLE "tai_khoan" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(254) NOT NULL,
    "mat_khau_hash" VARCHAR(255) NOT NULL,
    "vai_tro" VARCHAR(5) NOT NULL DEFAULT 'USER',
    "trang_thai" VARCHAR(6) NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_tai_khoan" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vi_tri" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ten" VARCHAR(150) NOT NULL,
    "mo_ta" TEXT,
    "con_hieu_luc" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "pk_vi_tri" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ho_so_nguoi_dung" (
    "id" UUID NOT NULL,
    "ho_ten" VARCHAR(150) NOT NULL,
    "so_dien_thoai" VARCHAR(20),
    "vi_tri_mong_muon_id" UUID,
    "ky_nang" TEXT,

    CONSTRAINT "pk_ho_so_nguoi_dung" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ho_so_quan_tri" (
    "id" UUID NOT NULL,
    "ho_ten" VARCHAR(150) NOT NULL,

    CONSTRAINT "pk_ho_so_quan_tri" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phien_dang_nhap" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tai_khoan_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),
    "het_han_at" TIMESTAMPTZ(6) NOT NULL,
    "thu_hoi_at" TIMESTAMPTZ(6),

    CONSTRAINT "pk_phien_dang_nhap" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chu_de" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ten" VARCHAR(150) NOT NULL,
    "mo_ta" TEXT NOT NULL,
    "noi_dung_mau" TEXT,
    "vi_tri_mau_id" UUID,
    "con_hieu_luc" BOOLEAN NOT NULL DEFAULT true,
    "cong_khai_mau" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "pk_chu_de" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bai_toan" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chu_de_id" UUID NOT NULL,
    "vi_tri_id" UUID NOT NULL,
    "tieu_de" VARCHAR(200) NOT NULL,
    "noi_dung" TEXT NOT NULL,
    "rang_buoc" TEXT,
    "do_kho" VARCHAR(6) NOT NULL,
    "trang_thai" VARCHAR(9) NOT NULL DEFAULT 'DRAFT',
    "quan_tri_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_bai_toan" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_case" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "bai_toan_id" UUID NOT NULL,
    "thu_tu" INTEGER NOT NULL,
    "loai" VARCHAR(6) NOT NULL,
    "dau_vao" TEXT NOT NULL,
    "ket_qua_mong_doi" TEXT NOT NULL,
    "gioi_han_ms" INTEGER NOT NULL,
    "gioi_han_kb" INTEGER NOT NULL,

    CONSTRAINT "pk_test_case" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "yeu_thich" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nguoi_dung_id" UUID NOT NULL,
    "bai_toan_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_yeu_thich" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goi_dich_vu" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ma" VARCHAR(40) NOT NULL,
    "ten" VARCHAR(150) NOT NULL,
    "gia_cong_bo" DECIMAL(14,2) NOT NULL,
    "don_vi_tien" CHAR(3) NOT NULL,
    "quyen_loi" TEXT NOT NULL,
    "gioi_han_phien" INTEGER,
    "gioi_han_goi_y" INTEGER,
    "thoi_han_ngay" INTEGER,
    "cong_khai" BOOLEAN NOT NULL DEFAULT false,
    "mac_dinh" BOOLEAN NOT NULL DEFAULT false,
    "con_hieu_luc" BOOLEAN NOT NULL DEFAULT true,
    "quan_tri_id" UUID NOT NULL,

    CONSTRAINT "pk_goi_dich_vu" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quyen_su_dung_goi" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nguoi_dung_id" UUID NOT NULL,
    "goi_id" UUID NOT NULL,
    "bat_dau_at" TIMESTAMPTZ(6) NOT NULL,
    "ket_thuc_at" TIMESTAMPTZ(6),
    "gioi_han_phien" INTEGER,
    "gioi_han_goi_y" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_quyen_su_dung_goi" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cau_hinh_ai" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ten_dich_vu" VARCHAR(100) NOT NULL,
    "ten_mo_hinh" VARCHAR(150) NOT NULL,
    "tham_so" JSONB NOT NULL,
    "con_hieu_luc" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "pk_cau_hinh_ai" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prompt_template" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ma" VARCHAR(60) NOT NULL,
    "ten" VARCHAR(150) NOT NULL,
    "muc_dich" VARCHAR(32) NOT NULL,
    "con_hieu_luc" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "pk_prompt_template" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phien_ban_prompt" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "prompt_id" UUID NOT NULL,
    "so_phien_ban" INTEGER NOT NULL,
    "cau_hinh_ai_id" UUID NOT NULL,
    "noi_dung" TEXT NOT NULL,
    "quan_tri_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_phien_ban_prompt" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rubric" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ma" VARCHAR(60) NOT NULL,
    "ten" VARCHAR(150) NOT NULL,
    "con_hieu_luc" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "pk_rubric" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phien_ban_rubric" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "rubric_id" UUID NOT NULL,
    "so_phien_ban" INTEGER NOT NULL,
    "trang_thai" VARCHAR(9) NOT NULL DEFAULT 'DRAFT',
    "quan_tri_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_phien_ban_rubric" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tieu_chi_rubric" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phien_ban_rubric_id" UUID NOT NULL,
    "ma" VARCHAR(40) NOT NULL,
    "ten" VARCHAR(150) NOT NULL,
    "mo_ta" TEXT NOT NULL,
    "trong_so" DECIMAL(6,5) NOT NULL,
    "diem_toi_da" DECIMAL(8,3) NOT NULL,
    "thu_tu" INTEGER NOT NULL,

    CONSTRAINT "pk_tieu_chi_rubric" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tep_cv" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nguoi_dung_id" UUID NOT NULL,
    "khoa_luu_tru" VARCHAR(255) NOT NULL,
    "ten_goc" VARCHAR(255) NOT NULL,
    "dinh_dang" VARCHAR(4) NOT NULL,
    "dung_luong_byte" BIGINT NOT NULL,
    "dong_y_at" TIMESTAMPTZ(6) NOT NULL,
    "trang_thai" VARCHAR(9) NOT NULL DEFAULT 'UPLOADED',
    "van_ban_trich_xuat" TEXT,
    "phien_ban_prompt_id" UUID,
    "du_lieu_ai" JSONB,
    "ma_loi" VARCHAR(80),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),
    "da_xoa_tep_at" TIMESTAMPTZ(6),

    CONSTRAINT "pk_tep_cv" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cv_xac_nhan" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tep_cv_id" UUID NOT NULL,
    "du_lieu_xac_nhan" JSONB NOT NULL,
    "xac_nhan_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_cv_xac_nhan" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phieu_khao_sat" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nguoi_dung_id" UUID NOT NULL,
    "ma_phien_ban_bang_hoi" VARCHAR(40) NOT NULL,
    "request_key" VARCHAR(80) NOT NULL,
    "cau_tra_loi" JSONB NOT NULL,
    "dong_y_xu_ly_at" TIMESTAMPTZ(6) NOT NULL,
    "phien_ban_prompt_id" UUID,
    "du_lieu_ai" JSONB,
    "trang_thai" VARCHAR(10) NOT NULL DEFAULT 'SUBMITTED',
    "ma_loi" VARCHAR(80),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),
    "phan_tich_at" TIMESTAMPTZ(6),

    CONSTRAINT "pk_phieu_khao_sat" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "khao_sat_xac_nhan" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phieu_khao_sat_id" UUID NOT NULL,
    "du_lieu_xac_nhan" JSONB NOT NULL,
    "xac_nhan_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_khao_sat_xac_nhan" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phien_phong_van" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nguoi_dung_id" UUID NOT NULL,
    "chu_de_id" UUID NOT NULL,
    "vi_tri_id" UUID NOT NULL,
    "ten_chu_de_snapshot" VARCHAR(150) NOT NULL,
    "ten_vi_tri_snapshot" VARCHAR(150) NOT NULL,
    "do_kho" VARCHAR(6) NOT NULL,
    "thoi_luong_phut" INTEGER NOT NULL,
    "cv_xac_nhan_id" UUID,
    "khao_sat_xac_nhan_id" UUID,
    "quyen_goi_id" UUID NOT NULL,
    "gioi_han_goi_y_snapshot" INTEGER,
    "phien_ban_rubric_id" UUID NOT NULL,
    "trang_thai" VARCHAR(9) NOT NULL DEFAULT 'READY',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),
    "bat_dau_at" TIMESTAMPTZ(6),
    "het_han_at" TIMESTAMPTZ(6),
    "ket_thuc_at" TIMESTAMPTZ(6),
    "ly_do_ket_thuc" VARCHAR(7),

    CONSTRAINT "pk_phien_phong_van" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "luot_phong_van" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phien_id" UUID NOT NULL,
    "quyen_goi_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "pk_luot_phong_van" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ban_ghi_hoi_thoai" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phien_id" UUID NOT NULL,
    "thu_tu" INTEGER NOT NULL,
    "loai" VARCHAR(8) NOT NULL,
    "request_key" VARCHAR(96) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_ban_ghi_hoi_thoai" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cau_hoi_phien" (
    "id" UUID NOT NULL,
    "bai_toan_id" UUID,
    "loai_cau_hoi" VARCHAR(4) NOT NULL,
    "noi_dung" TEXT NOT NULL,
    "de_bai_snapshot" TEXT,
    "phien_ban_prompt_id" UUID NOT NULL,

    CONSTRAINT "pk_cau_hoi_phien" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cau_tra_loi" (
    "id" UUID NOT NULL,
    "cau_hoi_id" UUID NOT NULL,
    "noi_dung" TEXT,
    "ma_nguon" TEXT,
    "ngon_ngu" VARCHAR(40),
    "phien_ban_runtime" VARCHAR(80),

    CONSTRAINT "pk_cau_tra_loi" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goi_y" (
    "id" UUID NOT NULL,
    "cau_hoi_id" UUID NOT NULL,
    "noi_dung" TEXT NOT NULL,
    "phien_ban_prompt_id" UUID NOT NULL,

    CONSTRAINT "pk_goi_y" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phan_hoi_ai" (
    "id" UUID NOT NULL,
    "cau_tra_loi_id" UUID NOT NULL,
    "noi_dung" TEXT NOT NULL,
    "phien_ban_prompt_id" UUID NOT NULL,

    CONSTRAINT "pk_phan_hoi_ai" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ket_qua_chay_code" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "cau_hoi_id" UUID NOT NULL,
    "cau_tra_loi_id" UUID,
    "request_key" VARCHAR(96) NOT NULL,
    "muc_dich" VARCHAR(6) NOT NULL,
    "ma_nguon_snapshot" TEXT NOT NULL,
    "ngon_ngu" VARCHAR(40) NOT NULL,
    "phien_ban_runtime" VARCHAR(80) NOT NULL,
    "trang_thai" VARCHAR(7) NOT NULL DEFAULT 'QUEUED',
    "thong_bao_loi" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),
    "hoan_tat_at" TIMESTAMPTZ(6),

    CONSTRAINT "pk_ket_qua_chay_code" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ket_qua_test_case" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ket_qua_chay_id" UUID NOT NULL,
    "test_case_id" UUID NOT NULL,
    "thu_tu" INTEGER NOT NULL,
    "loai_snapshot" VARCHAR(6) NOT NULL,
    "dau_vao_snapshot" TEXT NOT NULL,
    "mong_doi_snapshot" TEXT NOT NULL,
    "gioi_han_ms_snapshot" INTEGER NOT NULL,
    "gioi_han_kb_snapshot" INTEGER NOT NULL,
    "ket_qua_thuc_te" TEXT,
    "trang_thai" VARCHAR(7) NOT NULL DEFAULT 'QUEUED',
    "thoi_gian_ms" DECIMAL(12,3),
    "bo_nho_kb" BIGINT,

    CONSTRAINT "pk_ket_qua_test_case" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bao_cao_danh_gia" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "phien_id" UUID NOT NULL,
    "phien_ban_prompt_id" UUID NOT NULL,
    "trang_thai" VARCHAR(10) NOT NULL DEFAULT 'PENDING',
    "tong_diem" DECIMAL(8,3),
    "nhan_xet" TEXT,
    "diem_manh" TEXT,
    "diem_can_cai_thien" TEXT,
    "de_xuat_cai_thien" TEXT,
    "ma_loi" VARCHAR(80),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),
    "hoan_tat_at" TIMESTAMPTZ(6),

    CONSTRAINT "pk_bao_cao_danh_gia" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "diem_tieu_chi" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "bao_cao_id" UUID NOT NULL,
    "tieu_chi_id" UUID NOT NULL,
    "diem" DECIMAL(8,3) NOT NULL,
    "nhan_xet" TEXT NOT NULL,

    CONSTRAINT "pk_diem_tieu_chi" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "de_xuat_toi_uu" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "cau_tra_loi_id" UUID NOT NULL,
    "phien_ban_prompt_id" UUID NOT NULL,
    "request_key" VARCHAR(96) NOT NULL,
    "trang_thai" VARCHAR(10) NOT NULL DEFAULT 'PENDING',
    "noi_dung" TEXT,
    "ma_nguon_de_xuat" TEXT,
    "ma_loi" VARCHAR(80),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),

    CONSTRAINT "pk_de_xuat_toi_uu" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ban_nhap_ai" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "quan_tri_id" UUID NOT NULL,
    "phien_ban_prompt_id" UUID NOT NULL,
    "request_key" VARCHAR(96) NOT NULL,
    "yeu_cau" TEXT NOT NULL,
    "trang_thai" VARCHAR(8) NOT NULL DEFAULT 'PENDING',
    "de_xuat" JSONB,
    "bai_toan_id" UUID,
    "ma_loi" VARCHAR(80),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),
    "duyet_at" TIMESTAMPTZ(6),

    CONSTRAINT "pk_ban_nhap_ai" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "phan_hoi" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nguoi_dung_id" UUID NOT NULL,
    "bai_toan_id" UUID,
    "cau_hoi_id" UUID,
    "loai" VARCHAR(10) NOT NULL,
    "noi_dung" TEXT NOT NULL,
    "trang_thai" VARCHAR(11) NOT NULL DEFAULT 'OPEN',
    "quan_tri_xu_ly_id" UUID,
    "ket_qua_xu_ly" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT clock_timestamp(),
    "xu_ly_at" TIMESTAMPTZ(6),

    CONSTRAINT "pk_phan_hoi" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_tai_khoan_1" ON "tai_khoan"("email");

-- CreateIndex
CREATE UNIQUE INDEX "uq_vi_tri_1" ON "vi_tri"("ten");

-- CreateIndex
CREATE INDEX "ix_ho_so_nguoi_dung_vi_tri_mong_muon_id" ON "ho_so_nguoi_dung"("vi_tri_mong_muon_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_phien_dang_nhap_1" ON "phien_dang_nhap"("token_hash");

-- CreateIndex
CREATE INDEX "ix_phien_dang_nhap_tai_khoan_id" ON "phien_dang_nhap"("tai_khoan_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_chu_de_1" ON "chu_de"("ten");

-- CreateIndex
CREATE INDEX "ix_chu_de_vi_tri_mau_id" ON "chu_de"("vi_tri_mau_id");

-- CreateIndex
CREATE INDEX "ix_bai_toan_loc" ON "bai_toan"("chu_de_id", "vi_tri_id", "do_kho", "trang_thai");

-- CreateIndex
CREATE INDEX "ix_bai_toan_vi_tri_id" ON "bai_toan"("vi_tri_id");

-- CreateIndex
CREATE INDEX "ix_bai_toan_quan_tri_id" ON "bai_toan"("quan_tri_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_test_case_1" ON "test_case"("bai_toan_id", "thu_tu");

-- CreateIndex
CREATE INDEX "ix_yeu_thich_bai_toan_id" ON "yeu_thich"("bai_toan_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_yeu_thich_1" ON "yeu_thich"("nguoi_dung_id", "bai_toan_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_goi_dich_vu_1" ON "goi_dich_vu"("ma");

-- CreateIndex
CREATE INDEX "ix_goi_dich_vu_quan_tri_id" ON "goi_dich_vu"("quan_tri_id");

-- CreateIndex
CREATE INDEX "ix_quyen_su_dung_goi_nguoi_dung_id" ON "quyen_su_dung_goi"("nguoi_dung_id");

-- CreateIndex
CREATE INDEX "ix_quyen_su_dung_goi_goi_id" ON "quyen_su_dung_goi"("goi_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_prompt_template_1" ON "prompt_template"("ma");

-- CreateIndex
CREATE INDEX "ix_phien_ban_prompt_cau_hinh_ai_id" ON "phien_ban_prompt"("cau_hinh_ai_id");

-- CreateIndex
CREATE INDEX "ix_phien_ban_prompt_quan_tri_id" ON "phien_ban_prompt"("quan_tri_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_phien_ban_prompt_1" ON "phien_ban_prompt"("prompt_id", "so_phien_ban");

-- CreateIndex
CREATE UNIQUE INDEX "uq_rubric_1" ON "rubric"("ma");

-- CreateIndex
CREATE INDEX "ix_phien_ban_rubric_quan_tri_id" ON "phien_ban_rubric"("quan_tri_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_phien_ban_rubric_1" ON "phien_ban_rubric"("rubric_id", "so_phien_ban");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tieu_chi_rubric_1" ON "tieu_chi_rubric"("phien_ban_rubric_id", "ma");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tieu_chi_rubric_2" ON "tieu_chi_rubric"("phien_ban_rubric_id", "thu_tu");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tep_cv_1" ON "tep_cv"("khoa_luu_tru");

-- CreateIndex
CREATE INDEX "ix_tep_cv_nguoi_dung_id" ON "tep_cv"("nguoi_dung_id");

-- CreateIndex
CREATE INDEX "ix_tep_cv_phien_ban_prompt_id" ON "tep_cv"("phien_ban_prompt_id");

-- CreateIndex
CREATE INDEX "ix_cv_xac_nhan_tep_cv_id" ON "cv_xac_nhan"("tep_cv_id");

-- CreateIndex
CREATE INDEX "ix_phieu_khao_sat_nguoi_dung_created_at" ON "phieu_khao_sat"("nguoi_dung_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_phieu_khao_sat_phien_ban_prompt_id" ON "phieu_khao_sat"("phien_ban_prompt_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_phieu_khao_sat_nguoi_dung_request_key" ON "phieu_khao_sat"("nguoi_dung_id", "request_key");

-- CreateIndex
CREATE UNIQUE INDEX "uq_khao_sat_xac_nhan_1" ON "khao_sat_xac_nhan"("phieu_khao_sat_id");

-- CreateIndex
CREATE INDEX "ix_phien_lich_su" ON "phien_phong_van"("nguoi_dung_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "ix_phien_phong_van_chu_de_id" ON "phien_phong_van"("chu_de_id");

-- CreateIndex
CREATE INDEX "ix_phien_phong_van_vi_tri_id" ON "phien_phong_van"("vi_tri_id");

-- CreateIndex
CREATE INDEX "ix_phien_phong_van_cv_xac_nhan_id" ON "phien_phong_van"("cv_xac_nhan_id");

-- CreateIndex
CREATE INDEX "ix_phien_phong_van_khao_sat_xac_nhan_id" ON "phien_phong_van"("khao_sat_xac_nhan_id");

-- CreateIndex
CREATE INDEX "ix_phien_phong_van_quyen_goi_id" ON "phien_phong_van"("quyen_goi_id");

-- CreateIndex
CREATE INDEX "ix_phien_phong_van_phien_ban_rubric_id" ON "phien_phong_van"("phien_ban_rubric_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_luot_phong_van_1" ON "luot_phong_van"("phien_id");

-- CreateIndex
CREATE INDEX "ix_luot_phong_van_quyen_goi_id" ON "luot_phong_van"("quyen_goi_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ban_ghi_hoi_thoai_1" ON "ban_ghi_hoi_thoai"("phien_id", "thu_tu");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ban_ghi_hoi_thoai_2" ON "ban_ghi_hoi_thoai"("phien_id", "request_key");

-- CreateIndex
CREATE INDEX "ix_cau_hoi_phien_bai_toan_id" ON "cau_hoi_phien"("bai_toan_id");

-- CreateIndex
CREATE INDEX "ix_cau_hoi_phien_phien_ban_prompt_id" ON "cau_hoi_phien"("phien_ban_prompt_id");

-- CreateIndex
CREATE INDEX "ix_cau_tra_loi_cau_hoi_id" ON "cau_tra_loi"("cau_hoi_id");

-- CreateIndex
CREATE INDEX "ix_goi_y_cau_hoi_id" ON "goi_y"("cau_hoi_id");

-- CreateIndex
CREATE INDEX "ix_goi_y_phien_ban_prompt_id" ON "goi_y"("phien_ban_prompt_id");

-- CreateIndex
CREATE INDEX "ix_phan_hoi_ai_cau_tra_loi_id" ON "phan_hoi_ai"("cau_tra_loi_id");

-- CreateIndex
CREATE INDEX "ix_phan_hoi_ai_phien_ban_prompt_id" ON "phan_hoi_ai"("phien_ban_prompt_id");

-- CreateIndex
CREATE INDEX "ix_ket_qua_chay_code_cau_tra_loi_id" ON "ket_qua_chay_code"("cau_tra_loi_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ket_qua_chay_code_1" ON "ket_qua_chay_code"("cau_hoi_id", "request_key");

-- CreateIndex
CREATE INDEX "ix_ket_qua_test_case_test_case_id" ON "ket_qua_test_case"("test_case_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ket_qua_test_case_1" ON "ket_qua_test_case"("ket_qua_chay_id", "test_case_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ket_qua_test_case_2" ON "ket_qua_test_case"("ket_qua_chay_id", "thu_tu");

-- CreateIndex
CREATE UNIQUE INDEX "uq_bao_cao_danh_gia_1" ON "bao_cao_danh_gia"("phien_id");

-- CreateIndex
CREATE INDEX "ix_bao_cao_danh_gia_phien_ban_prompt_id" ON "bao_cao_danh_gia"("phien_ban_prompt_id");

-- CreateIndex
CREATE INDEX "ix_diem_tieu_chi_tieu_chi_id" ON "diem_tieu_chi"("tieu_chi_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_diem_tieu_chi_1" ON "diem_tieu_chi"("bao_cao_id", "tieu_chi_id");

-- CreateIndex
CREATE INDEX "ix_de_xuat_toi_uu_phien_ban_prompt_id" ON "de_xuat_toi_uu"("phien_ban_prompt_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_de_xuat_toi_uu_1" ON "de_xuat_toi_uu"("cau_tra_loi_id", "request_key");

-- CreateIndex
CREATE INDEX "ix_ban_nhap_ai_phien_ban_prompt_id" ON "ban_nhap_ai"("phien_ban_prompt_id");

-- CreateIndex
CREATE INDEX "ix_ban_nhap_ai_bai_toan_id" ON "ban_nhap_ai"("bai_toan_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_ban_nhap_ai_1" ON "ban_nhap_ai"("quan_tri_id", "request_key");

-- CreateIndex
CREATE INDEX "ix_phan_hoi_nguoi_dung_id" ON "phan_hoi"("nguoi_dung_id");

-- CreateIndex
CREATE INDEX "ix_phan_hoi_bai_toan_id" ON "phan_hoi"("bai_toan_id");

-- CreateIndex
CREATE INDEX "ix_phan_hoi_cau_hoi_id" ON "phan_hoi"("cau_hoi_id");

-- CreateIndex
CREATE INDEX "ix_phan_hoi_quan_tri_xu_ly_id" ON "phan_hoi"("quan_tri_xu_ly_id");

-- AddForeignKey
ALTER TABLE "ho_so_nguoi_dung" ADD CONSTRAINT "ho_so_nguoi_dung_id_fkey" FOREIGN KEY ("id") REFERENCES "tai_khoan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ho_so_nguoi_dung" ADD CONSTRAINT "ho_so_nguoi_dung_vi_tri_mong_muon_id_fkey" FOREIGN KEY ("vi_tri_mong_muon_id") REFERENCES "vi_tri"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ho_so_quan_tri" ADD CONSTRAINT "ho_so_quan_tri_id_fkey" FOREIGN KEY ("id") REFERENCES "tai_khoan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_dang_nhap" ADD CONSTRAINT "phien_dang_nhap_tai_khoan_id_fkey" FOREIGN KEY ("tai_khoan_id") REFERENCES "tai_khoan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "chu_de" ADD CONSTRAINT "chu_de_vi_tri_mau_id_fkey" FOREIGN KEY ("vi_tri_mau_id") REFERENCES "vi_tri"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "bai_toan" ADD CONSTRAINT "bai_toan_chu_de_id_fkey" FOREIGN KEY ("chu_de_id") REFERENCES "chu_de"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "bai_toan" ADD CONSTRAINT "bai_toan_vi_tri_id_fkey" FOREIGN KEY ("vi_tri_id") REFERENCES "vi_tri"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "bai_toan" ADD CONSTRAINT "bai_toan_quan_tri_id_fkey" FOREIGN KEY ("quan_tri_id") REFERENCES "ho_so_quan_tri"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "test_case" ADD CONSTRAINT "test_case_bai_toan_id_fkey" FOREIGN KEY ("bai_toan_id") REFERENCES "bai_toan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "yeu_thich" ADD CONSTRAINT "yeu_thich_nguoi_dung_id_fkey" FOREIGN KEY ("nguoi_dung_id") REFERENCES "ho_so_nguoi_dung"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "yeu_thich" ADD CONSTRAINT "yeu_thich_bai_toan_id_fkey" FOREIGN KEY ("bai_toan_id") REFERENCES "bai_toan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "goi_dich_vu" ADD CONSTRAINT "goi_dich_vu_quan_tri_id_fkey" FOREIGN KEY ("quan_tri_id") REFERENCES "ho_so_quan_tri"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "quyen_su_dung_goi" ADD CONSTRAINT "quyen_su_dung_goi_nguoi_dung_id_fkey" FOREIGN KEY ("nguoi_dung_id") REFERENCES "ho_so_nguoi_dung"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "quyen_su_dung_goi" ADD CONSTRAINT "quyen_su_dung_goi_goi_id_fkey" FOREIGN KEY ("goi_id") REFERENCES "goi_dich_vu"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_ban_prompt" ADD CONSTRAINT "phien_ban_prompt_prompt_id_fkey" FOREIGN KEY ("prompt_id") REFERENCES "prompt_template"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_ban_prompt" ADD CONSTRAINT "phien_ban_prompt_cau_hinh_ai_id_fkey" FOREIGN KEY ("cau_hinh_ai_id") REFERENCES "cau_hinh_ai"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_ban_prompt" ADD CONSTRAINT "phien_ban_prompt_quan_tri_id_fkey" FOREIGN KEY ("quan_tri_id") REFERENCES "ho_so_quan_tri"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_ban_rubric" ADD CONSTRAINT "phien_ban_rubric_rubric_id_fkey" FOREIGN KEY ("rubric_id") REFERENCES "rubric"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_ban_rubric" ADD CONSTRAINT "phien_ban_rubric_quan_tri_id_fkey" FOREIGN KEY ("quan_tri_id") REFERENCES "ho_so_quan_tri"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "tieu_chi_rubric" ADD CONSTRAINT "tieu_chi_rubric_phien_ban_rubric_id_fkey" FOREIGN KEY ("phien_ban_rubric_id") REFERENCES "phien_ban_rubric"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "tep_cv" ADD CONSTRAINT "tep_cv_nguoi_dung_id_fkey" FOREIGN KEY ("nguoi_dung_id") REFERENCES "ho_so_nguoi_dung"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "tep_cv" ADD CONSTRAINT "tep_cv_phien_ban_prompt_id_fkey" FOREIGN KEY ("phien_ban_prompt_id") REFERENCES "phien_ban_prompt"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "cv_xac_nhan" ADD CONSTRAINT "cv_xac_nhan_tep_cv_id_fkey" FOREIGN KEY ("tep_cv_id") REFERENCES "tep_cv"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phieu_khao_sat" ADD CONSTRAINT "phieu_khao_sat_nguoi_dung_id_fkey" FOREIGN KEY ("nguoi_dung_id") REFERENCES "ho_so_nguoi_dung"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phieu_khao_sat" ADD CONSTRAINT "phieu_khao_sat_phien_ban_prompt_id_fkey" FOREIGN KEY ("phien_ban_prompt_id") REFERENCES "phien_ban_prompt"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "khao_sat_xac_nhan" ADD CONSTRAINT "khao_sat_xac_nhan_phieu_khao_sat_id_fkey" FOREIGN KEY ("phieu_khao_sat_id") REFERENCES "phieu_khao_sat"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_phong_van" ADD CONSTRAINT "phien_phong_van_nguoi_dung_id_fkey" FOREIGN KEY ("nguoi_dung_id") REFERENCES "ho_so_nguoi_dung"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_phong_van" ADD CONSTRAINT "phien_phong_van_chu_de_id_fkey" FOREIGN KEY ("chu_de_id") REFERENCES "chu_de"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_phong_van" ADD CONSTRAINT "phien_phong_van_vi_tri_id_fkey" FOREIGN KEY ("vi_tri_id") REFERENCES "vi_tri"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_phong_van" ADD CONSTRAINT "phien_phong_van_cv_xac_nhan_id_fkey" FOREIGN KEY ("cv_xac_nhan_id") REFERENCES "cv_xac_nhan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_phong_van" ADD CONSTRAINT "phien_phong_van_khao_sat_xac_nhan_id_fkey" FOREIGN KEY ("khao_sat_xac_nhan_id") REFERENCES "khao_sat_xac_nhan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_phong_van" ADD CONSTRAINT "phien_phong_van_quyen_goi_id_fkey" FOREIGN KEY ("quyen_goi_id") REFERENCES "quyen_su_dung_goi"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phien_phong_van" ADD CONSTRAINT "phien_phong_van_phien_ban_rubric_id_fkey" FOREIGN KEY ("phien_ban_rubric_id") REFERENCES "phien_ban_rubric"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "luot_phong_van" ADD CONSTRAINT "luot_phong_van_phien_id_fkey" FOREIGN KEY ("phien_id") REFERENCES "phien_phong_van"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "luot_phong_van" ADD CONSTRAINT "luot_phong_van_quyen_goi_id_fkey" FOREIGN KEY ("quyen_goi_id") REFERENCES "quyen_su_dung_goi"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ban_ghi_hoi_thoai" ADD CONSTRAINT "ban_ghi_hoi_thoai_phien_id_fkey" FOREIGN KEY ("phien_id") REFERENCES "phien_phong_van"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "cau_hoi_phien" ADD CONSTRAINT "cau_hoi_phien_id_fkey" FOREIGN KEY ("id") REFERENCES "ban_ghi_hoi_thoai"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "cau_hoi_phien" ADD CONSTRAINT "cau_hoi_phien_bai_toan_id_fkey" FOREIGN KEY ("bai_toan_id") REFERENCES "bai_toan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "cau_hoi_phien" ADD CONSTRAINT "cau_hoi_phien_phien_ban_prompt_id_fkey" FOREIGN KEY ("phien_ban_prompt_id") REFERENCES "phien_ban_prompt"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "cau_tra_loi" ADD CONSTRAINT "cau_tra_loi_id_fkey" FOREIGN KEY ("id") REFERENCES "ban_ghi_hoi_thoai"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "cau_tra_loi" ADD CONSTRAINT "cau_tra_loi_cau_hoi_id_fkey" FOREIGN KEY ("cau_hoi_id") REFERENCES "cau_hoi_phien"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "goi_y" ADD CONSTRAINT "goi_y_id_fkey" FOREIGN KEY ("id") REFERENCES "ban_ghi_hoi_thoai"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "goi_y" ADD CONSTRAINT "goi_y_cau_hoi_id_fkey" FOREIGN KEY ("cau_hoi_id") REFERENCES "cau_hoi_phien"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "goi_y" ADD CONSTRAINT "goi_y_phien_ban_prompt_id_fkey" FOREIGN KEY ("phien_ban_prompt_id") REFERENCES "phien_ban_prompt"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phan_hoi_ai" ADD CONSTRAINT "phan_hoi_ai_id_fkey" FOREIGN KEY ("id") REFERENCES "ban_ghi_hoi_thoai"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phan_hoi_ai" ADD CONSTRAINT "phan_hoi_ai_cau_tra_loi_id_fkey" FOREIGN KEY ("cau_tra_loi_id") REFERENCES "cau_tra_loi"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phan_hoi_ai" ADD CONSTRAINT "phan_hoi_ai_phien_ban_prompt_id_fkey" FOREIGN KEY ("phien_ban_prompt_id") REFERENCES "phien_ban_prompt"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ket_qua_chay_code" ADD CONSTRAINT "ket_qua_chay_code_cau_hoi_id_fkey" FOREIGN KEY ("cau_hoi_id") REFERENCES "cau_hoi_phien"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ket_qua_chay_code" ADD CONSTRAINT "ket_qua_chay_code_cau_tra_loi_id_fkey" FOREIGN KEY ("cau_tra_loi_id") REFERENCES "cau_tra_loi"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ket_qua_test_case" ADD CONSTRAINT "ket_qua_test_case_ket_qua_chay_id_fkey" FOREIGN KEY ("ket_qua_chay_id") REFERENCES "ket_qua_chay_code"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ket_qua_test_case" ADD CONSTRAINT "ket_qua_test_case_test_case_id_fkey" FOREIGN KEY ("test_case_id") REFERENCES "test_case"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "bao_cao_danh_gia" ADD CONSTRAINT "bao_cao_danh_gia_phien_id_fkey" FOREIGN KEY ("phien_id") REFERENCES "phien_phong_van"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "bao_cao_danh_gia" ADD CONSTRAINT "bao_cao_danh_gia_phien_ban_prompt_id_fkey" FOREIGN KEY ("phien_ban_prompt_id") REFERENCES "phien_ban_prompt"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "diem_tieu_chi" ADD CONSTRAINT "diem_tieu_chi_bao_cao_id_fkey" FOREIGN KEY ("bao_cao_id") REFERENCES "bao_cao_danh_gia"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "diem_tieu_chi" ADD CONSTRAINT "diem_tieu_chi_tieu_chi_id_fkey" FOREIGN KEY ("tieu_chi_id") REFERENCES "tieu_chi_rubric"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "de_xuat_toi_uu" ADD CONSTRAINT "de_xuat_toi_uu_cau_tra_loi_id_fkey" FOREIGN KEY ("cau_tra_loi_id") REFERENCES "cau_tra_loi"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "de_xuat_toi_uu" ADD CONSTRAINT "de_xuat_toi_uu_phien_ban_prompt_id_fkey" FOREIGN KEY ("phien_ban_prompt_id") REFERENCES "phien_ban_prompt"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ban_nhap_ai" ADD CONSTRAINT "ban_nhap_ai_quan_tri_id_fkey" FOREIGN KEY ("quan_tri_id") REFERENCES "ho_so_quan_tri"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ban_nhap_ai" ADD CONSTRAINT "ban_nhap_ai_phien_ban_prompt_id_fkey" FOREIGN KEY ("phien_ban_prompt_id") REFERENCES "phien_ban_prompt"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "ban_nhap_ai" ADD CONSTRAINT "ban_nhap_ai_bai_toan_id_fkey" FOREIGN KEY ("bai_toan_id") REFERENCES "bai_toan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phan_hoi" ADD CONSTRAINT "phan_hoi_nguoi_dung_id_fkey" FOREIGN KEY ("nguoi_dung_id") REFERENCES "ho_so_nguoi_dung"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phan_hoi" ADD CONSTRAINT "phan_hoi_bai_toan_id_fkey" FOREIGN KEY ("bai_toan_id") REFERENCES "bai_toan"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phan_hoi" ADD CONSTRAINT "phan_hoi_cau_hoi_id_fkey" FOREIGN KEY ("cau_hoi_id") REFERENCES "cau_hoi_phien"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "phan_hoi" ADD CONSTRAINT "phan_hoi_quan_tri_xu_ly_id_fkey" FOREIGN KEY ("quan_tri_xu_ly_id") REFERENCES "ho_so_quan_tri"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
