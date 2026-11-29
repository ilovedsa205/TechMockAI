-- TechMockAI | Phase 1 database hardening
-- Source: TechMockAI_Database_Blueprint_35Tables.xlsx (Constraints + Data Dictionary)
-- Target: append to the UNAPPLIED init migration.sql after the generated tables,
-- indexes and foreign keys. Do NOT execute separately against a live database.
-- This phase contains declarative CHECK constraints and two missing indexes only.
-- Cross-table rules, immutable snapshots, lifecycle transitions and deferred
-- completeness checks are intentionally reserved for Phase 2 trigger functions.

-- -----------------------------------------------------------------------------
-- 1. Identity & access
-- -----------------------------------------------------------------------------
ALTER TABLE "tai_khoan"
  ADD CONSTRAINT "ck_tai_khoan_email_normalized"
    CHECK ("email" = lower(btrim("email")) AND position('@' IN "email") > 1),
  ADD CONSTRAINT "ck_tai_khoan_password_hash_nonempty"
    CHECK (length("mat_khau_hash") > 0),
  ADD CONSTRAINT "ck_tai_khoan_role"
    CHECK ("vai_tro" IN ('USER', 'ADMIN')),
  ADD CONSTRAINT "ck_tai_khoan_status"
    CHECK ("trang_thai" IN ('ACTIVE', 'LOCKED'));

ALTER TABLE "vi_tri"
  ADD CONSTRAINT "ck_vi_tri_ten_nonempty"
    CHECK (length(btrim("ten")) > 0);

ALTER TABLE "ho_so_nguoi_dung"
  ADD CONSTRAINT "ck_ho_so_nguoi_dung_ho_ten"
    CHECK (length(btrim("ho_ten")) > 0);

ALTER TABLE "ho_so_quan_tri"
  ADD CONSTRAINT "ck_ho_so_quan_tri_ho_ten"
    CHECK (length(btrim("ho_ten")) > 0);

ALTER TABLE "phien_dang_nhap"
  ADD CONSTRAINT "ck_phien_dang_nhap_token_hash"
    CHECK ("token_hash" ~ '^[0-9a-f]{64}$'),
  ADD CONSTRAINT "ck_phien_dang_nhap_expiry"
    CHECK ("het_han_at" > "created_at"),
  ADD CONSTRAINT "ck_phien_dang_nhap_revoked_at"
    CHECK ("thu_hoi_at" IS NULL OR "thu_hoi_at" >= "created_at");

ALTER TABLE "chu_de"
  ADD CONSTRAINT "ck_chu_de_ten_nonempty"
    CHECK (length(btrim("ten")) > 0);

-- -----------------------------------------------------------------------------
-- 2. Coding bank
-- -----------------------------------------------------------------------------
ALTER TABLE "bai_toan"
  ADD CONSTRAINT "ck_bai_toan_title_nonempty"
    CHECK (length(btrim("tieu_de")) > 0),
  ADD CONSTRAINT "ck_bai_toan_content_nonempty"
    CHECK (length(btrim("noi_dung")) > 0),
  ADD CONSTRAINT "ck_bai_toan_difficulty"
    CHECK ("do_kho" IN ('EASY', 'MEDIUM', 'HARD')),
  ADD CONSTRAINT "ck_bai_toan_status"
    CHECK ("trang_thai" IN ('DRAFT', 'PUBLISHED', 'HIDDEN'));

ALTER TABLE "test_case"
  ADD CONSTRAINT "ck_test_case_sequence_positive"
    CHECK ("thu_tu" > 0),
  ADD CONSTRAINT "ck_test_case_visibility"
    CHECK ("loai" IN ('SAMPLE', 'HIDDEN')),
  ADD CONSTRAINT "ck_test_case_time_limit_positive"
    CHECK ("gioi_han_ms" > 0),
  ADD CONSTRAINT "ck_test_case_memory_limit_positive"
    CHECK ("gioi_han_kb" > 0);

-- Blueprint specifies a functional title index for case-insensitive title lookup.
CREATE INDEX "ix_bai_toan_tieu_de"
  ON "bai_toan" (lower("tieu_de"));

-- -----------------------------------------------------------------------------
-- 3. Service plans and entitlements
-- -----------------------------------------------------------------------------
ALTER TABLE "goi_dich_vu"
  ADD CONSTRAINT "ck_goi_dich_vu_code_nonempty"
    CHECK (length(btrim("ma")) > 0),
  ADD CONSTRAINT "ck_goi_dich_vu_name_nonempty"
    CHECK (length(btrim("ten")) > 0),
  ADD CONSTRAINT "ck_goi_dich_vu_price_nonnegative"
    CHECK ("gia_cong_bo" >= 0),
  ADD CONSTRAINT "ck_goi_dich_vu_session_limit"
    CHECK ("gioi_han_phien" IS NULL OR "gioi_han_phien" >= 0),
  ADD CONSTRAINT "ck_goi_dich_vu_hint_limit"
    CHECK ("gioi_han_goi_y" IS NULL OR "gioi_han_goi_y" >= 0),
  ADD CONSTRAINT "ck_goi_dich_vu_duration_days"
    CHECK ("thoi_han_ngay" IS NULL OR "thoi_han_ngay" > 0),
  ADD CONSTRAINT "ck_goi_dich_vu_default_active"
    CHECK (NOT "mac_dinh" OR "con_hieu_luc");

-- At most one default plan; zero default plans are allowed.
CREATE UNIQUE INDEX "uq_goi_mac_dinh"
  ON "goi_dich_vu" ("mac_dinh")
  WHERE "mac_dinh";

ALTER TABLE "quyen_su_dung_goi"
  ADD CONSTRAINT "ck_quyen_goi_end_after_start"
    CHECK ("ket_thuc_at" IS NULL OR "ket_thuc_at" > "bat_dau_at"),
  ADD CONSTRAINT "ck_quyen_goi_session_limit"
    CHECK ("gioi_han_phien" IS NULL OR "gioi_han_phien" >= 0),
  ADD CONSTRAINT "ck_quyen_goi_hint_limit"
    CHECK ("gioi_han_goi_y" IS NULL OR "gioi_han_goi_y" >= 0);

-- -----------------------------------------------------------------------------
-- 4. AI configuration, prompts and rubrics
-- -----------------------------------------------------------------------------
ALTER TABLE "cau_hinh_ai"
  ADD CONSTRAINT "ck_cau_hinh_ai_parameters_object"
    CHECK (jsonb_typeof("tham_so") = 'object');

ALTER TABLE "prompt_template"
  ADD CONSTRAINT "ck_prompt_template_code_nonempty"
    CHECK (length(btrim("ma")) > 0),
  ADD CONSTRAINT "ck_prompt_template_name_nonempty"
    CHECK (length(btrim("ten")) > 0),
  ADD CONSTRAINT "ck_prompt_template_purpose"
    CHECK ("muc_dich" IN (
      'INTERVIEW', 'HINT', 'FEEDBACK', 'EVALUATION',
      'REFACTOR', 'CONTENT', 'CV', 'QUESTIONNAIRE_ANALYSIS'
    ));

ALTER TABLE "phien_ban_prompt"
  ADD CONSTRAINT "ck_phien_ban_prompt_version_positive"
    CHECK ("so_phien_ban" > 0),
  ADD CONSTRAINT "ck_phien_ban_prompt_content_nonempty"
    CHECK (length(btrim("noi_dung")) > 0);

ALTER TABLE "rubric"
  ADD CONSTRAINT "ck_rubric_code_nonempty"
    CHECK (length(btrim("ma")) > 0),
  ADD CONSTRAINT "ck_rubric_name_nonempty"
    CHECK (length(btrim("ten")) > 0);

ALTER TABLE "phien_ban_rubric"
  ADD CONSTRAINT "ck_phien_ban_rubric_version_positive"
    CHECK ("so_phien_ban" > 0),
  ADD CONSTRAINT "ck_phien_ban_rubric_status"
    CHECK ("trang_thai" IN ('DRAFT', 'PUBLISHED'));

ALTER TABLE "tieu_chi_rubric"
  ADD CONSTRAINT "ck_tieu_chi_code_nonempty"
    CHECK (length(btrim("ma")) > 0),
  ADD CONSTRAINT "ck_tieu_chi_name_nonempty"
    CHECK (length(btrim("ten")) > 0),
  ADD CONSTRAINT "ck_tieu_chi_weight"
    CHECK ("trong_so" > 0 AND "trong_so" <= 1),
  ADD CONSTRAINT "ck_tieu_chi_max_score_positive"
    CHECK ("diem_toi_da" > 0),
  ADD CONSTRAINT "ck_tieu_chi_sequence_positive"
    CHECK ("thu_tu" > 0);

-- -----------------------------------------------------------------------------
-- 5. CV and confirmed candidate snapshots
-- -----------------------------------------------------------------------------
ALTER TABLE "tep_cv"
  ADD CONSTRAINT "ck_tep_cv_format"
    CHECK ("dinh_dang" IN ('PDF', 'DOCX')),
  ADD CONSTRAINT "ck_tep_cv_size_positive"
    CHECK ("dung_luong_byte" > 0),
  ADD CONSTRAINT "ck_tep_cv_status"
    CHECK ("trang_thai" IN ('UPLOADED', 'EXTRACTED', 'ANALYZED', 'FAILED')),
  ADD CONSTRAINT "ck_tep_cv_extracted_text"
    CHECK ("trang_thai" NOT IN ('EXTRACTED', 'ANALYZED') OR
           ("van_ban_trich_xuat" IS NOT NULL AND length(btrim("van_ban_trich_xuat")) > 0)),
  ADD CONSTRAINT "ck_tep_cv_analyzed_data"
    CHECK ("trang_thai" <> 'ANALYZED' OR
           ("van_ban_trich_xuat" IS NOT NULL AND "du_lieu_ai" IS NOT NULL AND "phien_ban_prompt_id" IS NOT NULL)),
  ADD CONSTRAINT "ck_tep_cv_ai_data_object"
    CHECK ("du_lieu_ai" IS NULL OR jsonb_typeof("du_lieu_ai") = 'object'),
  ADD CONSTRAINT "ck_tep_cv_failed_error"
    CHECK ("trang_thai" <> 'FAILED' OR "ma_loi" IS NOT NULL),
  ADD CONSTRAINT "ck_tep_cv_consent_time"
    CHECK ("dong_y_at" <= "created_at"),
  ADD CONSTRAINT "ck_tep_cv_file_deleted_time"
    CHECK ("da_xoa_tep_at" IS NULL OR "da_xoa_tep_at" >= "created_at");

ALTER TABLE "cv_xac_nhan"
  ADD CONSTRAINT "ck_cv_xac_nhan_data_object"
    CHECK (jsonb_typeof("du_lieu_xac_nhan") = 'object');

-- -----------------------------------------------------------------------------
-- 6. Questionnaire (D-01)
-- -----------------------------------------------------------------------------
ALTER TABLE "phieu_khao_sat"
  ADD CONSTRAINT "ck_phieu_khao_sat_answers_object"
    CHECK (jsonb_typeof("cau_tra_loi") = 'object'),
  ADD CONSTRAINT "ck_phieu_khao_sat_ai_data_object"
    CHECK ("du_lieu_ai" IS NULL OR jsonb_typeof("du_lieu_ai") = 'object'),
  ADD CONSTRAINT "ck_phieu_khao_sat_status"
    CHECK ("trang_thai" IN ('SUBMITTED', 'ANALYZED', 'CONFIRMED', 'FAILED')),
  ADD CONSTRAINT "ck_phieu_khao_sat_analyzed_data"
    CHECK ("trang_thai" NOT IN ('ANALYZED', 'CONFIRMED') OR
           ("du_lieu_ai" IS NOT NULL AND "phien_ban_prompt_id" IS NOT NULL AND "phan_tich_at" IS NOT NULL)),
  ADD CONSTRAINT "ck_phieu_khao_sat_failed_error"
    CHECK ("trang_thai" <> 'FAILED' OR "ma_loi" IS NOT NULL),
  ADD CONSTRAINT "ck_phieu_khao_sat_consent_time"
    CHECK ("dong_y_xu_ly_at" <= "created_at");

ALTER TABLE "khao_sat_xac_nhan"
  ADD CONSTRAINT "ck_khao_sat_xac_nhan_data_object"
    CHECK (jsonb_typeof("du_lieu_xac_nhan") = 'object');

-- -----------------------------------------------------------------------------
-- 7. Interview session and transcript
-- -----------------------------------------------------------------------------
ALTER TABLE "phien_phong_van"
  ADD CONSTRAINT "ck_phien_phong_van_difficulty"
    CHECK ("do_kho" IN ('EASY', 'MEDIUM', 'HARD')),
  ADD CONSTRAINT "ck_phien_phong_van_duration_positive"
    CHECK ("thoi_luong_phut" > 0),
  ADD CONSTRAINT "ck_phien_phong_van_hint_limit"
    CHECK ("gioi_han_goi_y_snapshot" IS NULL OR "gioi_han_goi_y_snapshot" >= 0),
  ADD CONSTRAINT "ck_phien_phong_van_status"
    CHECK ("trang_thai" IN ('READY', 'ACTIVE', 'COMPLETED')),
  ADD CONSTRAINT "ck_phien_phong_van_completion_reason"
    CHECK ("ly_do_ket_thuc" IS NULL OR "ly_do_ket_thuc" IN ('SUBMIT', 'TIMEOUT')),
  ADD CONSTRAINT "ck_phien_phong_van_lifecycle_times"
    CHECK (
      ("trang_thai" = 'READY' AND "bat_dau_at" IS NULL AND "het_han_at" IS NULL AND "ket_thuc_at" IS NULL AND "ly_do_ket_thuc" IS NULL)
      OR
      ("trang_thai" = 'ACTIVE' AND "bat_dau_at" IS NOT NULL AND "het_han_at" > "bat_dau_at" AND "ket_thuc_at" IS NULL AND "ly_do_ket_thuc" IS NULL)
      OR
      ("trang_thai" = 'COMPLETED' AND "bat_dau_at" IS NOT NULL AND "het_han_at" > "bat_dau_at" AND "ket_thuc_at" >= "bat_dau_at" AND "ket_thuc_at" <= "het_han_at" AND "ly_do_ket_thuc" IS NOT NULL)
    ),
  ADD CONSTRAINT "ck_phien_phong_van_one_personalization_source"
    CHECK ("cv_xac_nhan_id" IS NULL OR "khao_sat_xac_nhan_id" IS NULL);

ALTER TABLE "ban_ghi_hoi_thoai"
  ADD CONSTRAINT "ck_ban_ghi_sequence_positive"
    CHECK ("thu_tu" > 0),
  ADD CONSTRAINT "ck_ban_ghi_type"
    CHECK ("loai" IN ('QUESTION', 'ANSWER', 'HINT', 'FEEDBACK')),
  ADD CONSTRAINT "ck_ban_ghi_request_key_nonempty"
    CHECK (length(btrim("request_key")) > 0);

ALTER TABLE "cau_hoi_phien"
  ADD CONSTRAINT "ck_cau_hoi_type"
    CHECK ("loai_cau_hoi" IN ('TEXT', 'CODE')),
  ADD CONSTRAINT "ck_cau_hoi_content_nonempty"
    CHECK (length(btrim("noi_dung")) > 0),
  ADD CONSTRAINT "ck_cau_hoi_code_has_problem"
    CHECK ("loai_cau_hoi" <> 'CODE' OR "bai_toan_id" IS NOT NULL);

ALTER TABLE "cau_tra_loi"
  ADD CONSTRAINT "ck_cau_tra_loi_has_content"
    CHECK (length(btrim(coalesce("noi_dung", ''))) > 0 OR length(btrim(coalesce("ma_nguon", ''))) > 0),
  ADD CONSTRAINT "ck_cau_tra_loi_code_metadata"
    CHECK (
      ("ma_nguon" IS NULL AND "ngon_ngu" IS NULL AND "phien_ban_runtime" IS NULL)
      OR
      ("ma_nguon" IS NOT NULL AND "ngon_ngu" IS NOT NULL AND "phien_ban_runtime" IS NOT NULL)
    );

ALTER TABLE "goi_y"
  ADD CONSTRAINT "ck_goi_y_content_nonempty"
    CHECK (length(btrim("noi_dung")) > 0);

ALTER TABLE "phan_hoi_ai"
  ADD CONSTRAINT "ck_phan_hoi_ai_content_nonempty"
    CHECK (length(btrim("noi_dung")) > 0);

-- -----------------------------------------------------------------------------
-- 8. Code execution
-- -----------------------------------------------------------------------------
ALTER TABLE "ket_qua_chay_code"
  ADD CONSTRAINT "ck_ket_qua_chay_request_key_nonempty"
    CHECK (length(btrim("request_key")) > 0),
  ADD CONSTRAINT "ck_ket_qua_chay_purpose"
    CHECK ("muc_dich" IN ('SAMPLE', 'FINAL')),
  ADD CONSTRAINT "ck_ket_qua_chay_status"
    CHECK ("trang_thai" IN ('QUEUED', 'RUNNING', 'READY', 'FAILED')),
  ADD CONSTRAINT "ck_ket_qua_chay_final_has_answer"
    CHECK ("muc_dich" <> 'FINAL' OR "cau_tra_loi_id" IS NOT NULL),
  ADD CONSTRAINT "ck_ket_qua_chay_completion_state"
    CHECK (("trang_thai" IN ('READY', 'FAILED') AND "hoan_tat_at" IS NOT NULL)
        OR ("trang_thai" IN ('QUEUED', 'RUNNING') AND "hoan_tat_at" IS NULL)),
  ADD CONSTRAINT "ck_ket_qua_chay_completed_time"
    CHECK ("hoan_tat_at" IS NULL OR "hoan_tat_at" >= "created_at");

ALTER TABLE "ket_qua_test_case"
  ADD CONSTRAINT "ck_ket_qua_test_sequence_positive"
    CHECK ("thu_tu" > 0),
  ADD CONSTRAINT "ck_ket_qua_test_type_snapshot"
    CHECK ("loai_snapshot" IN ('SAMPLE', 'HIDDEN')),
  ADD CONSTRAINT "ck_ket_qua_test_time_limit_positive"
    CHECK ("gioi_han_ms_snapshot" > 0),
  ADD CONSTRAINT "ck_ket_qua_test_memory_limit_positive"
    CHECK ("gioi_han_kb_snapshot" > 0),
  ADD CONSTRAINT "ck_ket_qua_test_status"
    CHECK ("trang_thai" IN ('QUEUED', 'PASS', 'FAIL', 'ERROR', 'TIMEOUT', 'MEMOUT')),
  ADD CONSTRAINT "ck_ket_qua_test_execution_time"
    CHECK ("thoi_gian_ms" IS NULL OR "thoi_gian_ms" >= 0),
  ADD CONSTRAINT "ck_ket_qua_test_memory_used"
    CHECK ("bo_nho_kb" IS NULL OR "bo_nho_kb" >= 0);

-- -----------------------------------------------------------------------------
-- 9. Evaluation reports and scoring
-- -----------------------------------------------------------------------------
ALTER TABLE "bao_cao_danh_gia"
  ADD CONSTRAINT "ck_bao_cao_status"
    CHECK ("trang_thai" IN ('PENDING', 'PROCESSING', 'READY', 'FAILED')),
  ADD CONSTRAINT "ck_bao_cao_total_score_range"
    CHECK ("tong_diem" IS NULL OR ("tong_diem" >= 0 AND "tong_diem" <= 100)),
  ADD CONSTRAINT "ck_bao_cao_payload_by_status"
    CHECK (
      ("trang_thai" = 'READY' AND "tong_diem" IS NOT NULL AND "nhan_xet" IS NOT NULL AND "diem_manh" IS NOT NULL AND "diem_can_cai_thien" IS NOT NULL AND "de_xuat_cai_thien" IS NOT NULL AND "ma_loi" IS NULL AND "hoan_tat_at" IS NOT NULL)
      OR
      ("trang_thai" = 'FAILED' AND "tong_diem" IS NULL AND "nhan_xet" IS NULL AND "diem_manh" IS NULL AND "diem_can_cai_thien" IS NULL AND "de_xuat_cai_thien" IS NULL AND "ma_loi" IS NOT NULL AND "hoan_tat_at" IS NOT NULL)
      OR
      ("trang_thai" IN ('PENDING', 'PROCESSING') AND "tong_diem" IS NULL AND "nhan_xet" IS NULL AND "diem_manh" IS NULL AND "diem_can_cai_thien" IS NULL AND "de_xuat_cai_thien" IS NULL AND "ma_loi" IS NULL AND "hoan_tat_at" IS NULL)
    ),
  ADD CONSTRAINT "ck_bao_cao_completed_time"
    CHECK ("hoan_tat_at" IS NULL OR "hoan_tat_at" >= "created_at");

ALTER TABLE "diem_tieu_chi"
  ADD CONSTRAINT "ck_diem_tieu_chi_nonnegative"
    CHECK ("diem" >= 0);

-- -----------------------------------------------------------------------------
-- 10. Optimization suggestions and administrator AI drafts
-- -----------------------------------------------------------------------------
ALTER TABLE "de_xuat_toi_uu"
  ADD CONSTRAINT "ck_de_xuat_request_key_nonempty"
    CHECK (length(btrim("request_key")) > 0),
  ADD CONSTRAINT "ck_de_xuat_status"
    CHECK ("trang_thai" IN ('PENDING', 'PROCESSING', 'READY', 'FAILED')),
  ADD CONSTRAINT "ck_de_xuat_payload_by_status"
    CHECK (
      ("trang_thai" = 'READY' AND "noi_dung" IS NOT NULL AND "ma_nguon_de_xuat" IS NOT NULL AND "ma_loi" IS NULL)
      OR
      ("trang_thai" = 'FAILED' AND "noi_dung" IS NULL AND "ma_nguon_de_xuat" IS NULL AND "ma_loi" IS NOT NULL)
      OR
      ("trang_thai" IN ('PENDING', 'PROCESSING') AND "noi_dung" IS NULL AND "ma_nguon_de_xuat" IS NULL AND "ma_loi" IS NULL)
    );

ALTER TABLE "ban_nhap_ai"
  ADD CONSTRAINT "ck_ban_nhap_ai_request_key_nonempty"
    CHECK (length(btrim("request_key")) > 0),
  ADD CONSTRAINT "ck_ban_nhap_ai_request_nonempty"
    CHECK (length(btrim("yeu_cau")) > 0),
  ADD CONSTRAINT "ck_ban_nhap_ai_status"
    CHECK ("trang_thai" IN ('PENDING', 'READY', 'FAILED', 'APPROVED', 'REJECTED')),
  ADD CONSTRAINT "ck_ban_nhap_ai_proposal_object"
    CHECK ("de_xuat" IS NULL OR jsonb_typeof("de_xuat") = 'object'),
  ADD CONSTRAINT "ck_ban_nhap_ai_proposal_required"
    CHECK ("trang_thai" NOT IN ('READY', 'APPROVED', 'REJECTED') OR "de_xuat" IS NOT NULL),
  ADD CONSTRAINT "ck_ban_nhap_ai_failed_error"
    CHECK ("trang_thai" <> 'FAILED' OR "ma_loi" IS NOT NULL),
  ADD CONSTRAINT "ck_ban_nhap_ai_review_state"
    CHECK (
      ("trang_thai" = 'APPROVED' AND "bai_toan_id" IS NOT NULL AND "duyet_at" IS NOT NULL)
      OR
      ("trang_thai" = 'REJECTED' AND "bai_toan_id" IS NULL AND "duyet_at" IS NOT NULL)
      OR
      ("trang_thai" IN ('PENDING', 'READY', 'FAILED') AND "bai_toan_id" IS NULL AND "duyet_at" IS NULL)
    );

-- -----------------------------------------------------------------------------
-- 11. User feedback
-- -----------------------------------------------------------------------------
ALTER TABLE "phan_hoi"
  ADD CONSTRAINT "ck_phan_hoi_type"
    CHECK ("loai" IN ('QUESTION', 'PROBLEM', 'GENERAL')),
  ADD CONSTRAINT "ck_phan_hoi_content_nonempty"
    CHECK (length(btrim("noi_dung")) > 0),
  ADD CONSTRAINT "ck_phan_hoi_status"
    CHECK ("trang_thai" IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'REJECTED')),
  ADD CONSTRAINT "ck_phan_hoi_target"
    CHECK (
      ("loai" = 'QUESTION' AND "cau_hoi_id" IS NOT NULL)
      OR
      ("loai" = 'PROBLEM' AND "bai_toan_id" IS NOT NULL AND "cau_hoi_id" IS NULL)
      OR
      ("loai" = 'GENERAL' AND "bai_toan_id" IS NULL AND "cau_hoi_id" IS NULL)
    ),
  ADD CONSTRAINT "ck_phan_hoi_resolution_required"
    CHECK ("trang_thai" NOT IN ('RESOLVED', 'REJECTED') OR
           ("quan_tri_xu_ly_id" IS NOT NULL AND "ket_qua_xu_ly" IS NOT NULL AND "xu_ly_at" IS NOT NULL)),
  ADD CONSTRAINT "ck_phan_hoi_resolved_time"
    CHECK ("xu_ly_at" IS NULL OR "xu_ly_at" >= "created_at");

-- End Phase 1. Phase 2 must add cross-table triggers, lifecycle/immutability
-- guards, deferred constraints, and the three SAMPLE-only views.
