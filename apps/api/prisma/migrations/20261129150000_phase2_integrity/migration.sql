-- TechMockAI | Phase 2 database integrity
-- Cross-table rules that CHECK constraints cannot express: role/profile agreement, immutability of
-- published versions and recorded history, the session lifecycle with server-assigned clocks, ordered and
-- same-session transcript rows, usage and hint limits under row locks, sandbox run rules, report completeness,
-- and three views that expose SAMPLE test data only.
--
-- Guards are deliberately written for INSERT/UPDATE. Deleting history is already blocked by the RESTRICT
-- foreign keys wherever something references the row.

-- ---------------------------------------------------------------------------
-- Generic helper: reject any UPDATE on an append-only table
-- ---------------------------------------------------------------------------
CREATE FUNCTION fn_bat_bien() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Bản ghi % là bất biến, không được cập nhật', TG_TABLE_NAME USING ERRCODE = '23000';
END $$;

-- ---------------------------------------------------------------------------
-- 1. Accounts and profiles
-- ---------------------------------------------------------------------------
CREATE FUNCTION fn_tai_khoan_vai_tro() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."vai_tro" IS DISTINCT FROM OLD."vai_tro" THEN
    RAISE EXCEPTION 'Vai trò của tài khoản không được thay đổi sau khi tạo' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_tai_khoan_vai_tro BEFORE UPDATE OF "vai_tro" ON "tai_khoan"
  FOR EACH ROW EXECUTE FUNCTION fn_tai_khoan_vai_tro();

CREATE FUNCTION fn_ho_so_vai_tro() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE required_role text := TG_ARGV[0];
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "tai_khoan" WHERE "id" = NEW."id" AND "vai_tro" = required_role) THEN
    RAISE EXCEPTION 'Hồ sơ % chỉ được tạo cho tài khoản có vai trò %', TG_TABLE_NAME, required_role USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_ho_so_user BEFORE INSERT ON "ho_so_nguoi_dung"
  FOR EACH ROW EXECUTE FUNCTION fn_ho_so_vai_tro('USER');
CREATE TRIGGER trg_ho_so_admin BEFORE INSERT ON "ho_so_quan_tri"
  FOR EACH ROW EXECUTE FUNCTION fn_ho_so_vai_tro('ADMIN');

-- ---------------------------------------------------------------------------
-- 2. Service plans and entitlements
-- ---------------------------------------------------------------------------
CREATE FUNCTION fn_cap_quyen() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE plan_active boolean;
BEGIN
  SELECT "con_hieu_luc" INTO plan_active FROM "goi_dich_vu" WHERE "id" = NEW."goi_id" FOR SHARE;
  IF plan_active IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Chỉ được cấp quyền từ gói dịch vụ còn hiệu lực' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_cap_quyen BEFORE INSERT ON "quyen_su_dung_goi"
  FOR EACH ROW EXECUTE FUNCTION fn_cap_quyen();
CREATE TRIGGER trg_quyen_su_dung_goi_bat_bien BEFORE UPDATE ON "quyen_su_dung_goi"
  FOR EACH ROW EXECUTE FUNCTION fn_bat_bien();

-- ---------------------------------------------------------------------------
-- 3. AI configuration, prompts and rubrics
-- ---------------------------------------------------------------------------
CREATE FUNCTION fn_cau_hinh_ai_giu() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."ten_dich_vu" IS DISTINCT FROM OLD."ten_dich_vu"
     OR NEW."ten_mo_hinh" IS DISTINCT FROM OLD."ten_mo_hinh"
     OR NEW."tham_so" IS DISTINCT FROM OLD."tham_so" THEN
    RAISE EXCEPTION 'Mô hình và tham số của cấu hình AI là bất biến; chỉ được đổi trạng thái hiệu lực' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_cau_hinh_ai_giu BEFORE UPDATE ON "cau_hinh_ai"
  FOR EACH ROW EXECUTE FUNCTION fn_cau_hinh_ai_giu();

CREATE FUNCTION fn_prompt_giu() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."id" IS DISTINCT FROM OLD."id" OR NEW."muc_dich" IS DISTINCT FROM OLD."muc_dich" THEN
    RAISE EXCEPTION 'Không được đổi định danh hoặc mục đích của mẫu prompt' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_prompt_giu BEFORE UPDATE ON "prompt_template"
  FOR EACH ROW EXECUTE FUNCTION fn_prompt_giu();

CREATE FUNCTION fn_prompt_phat_hanh() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE template_active boolean; config_active boolean;
BEGIN
  SELECT "con_hieu_luc" INTO template_active FROM "prompt_template" WHERE "id" = NEW."prompt_id" FOR SHARE;
  SELECT "con_hieu_luc" INTO config_active FROM "cau_hinh_ai" WHERE "id" = NEW."cau_hinh_ai_id" FOR SHARE;
  IF template_active IS DISTINCT FROM true OR config_active IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Chỉ phát hành phiên bản prompt cho mẫu và cấu hình AI còn hiệu lực' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_prompt_phat_hanh BEFORE INSERT ON "phien_ban_prompt"
  FOR EACH ROW EXECUTE FUNCTION fn_prompt_phat_hanh();
CREATE TRIGGER trg_phien_ban_prompt_bat_bien BEFORE UPDATE ON "phien_ban_prompt"
  FOR EACH ROW EXECUTE FUNCTION fn_bat_bien();

-- A published rubric version never changes; its criteria are only editable while the version is a draft.
CREATE FUNCTION fn_rubric_giu() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."trang_thai" = 'PUBLISHED' THEN
    RAISE EXCEPTION 'Phiên bản rubric đã công bố là bất biến' USING ERRCODE = '23000';
  END IF;
  IF NEW."rubric_id" IS DISTINCT FROM OLD."rubric_id" OR NEW."so_phien_ban" IS DISTINCT FROM OLD."so_phien_ban" THEN
    RAISE EXCEPTION 'Không được đổi rubric hoặc số phiên bản' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_rubric_giu BEFORE UPDATE ON "phien_ban_rubric"
  FOR EACH ROW EXECUTE FUNCTION fn_rubric_giu();

CREATE FUNCTION fn_tieu_chi_giu() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE version_status text; version_id uuid;
BEGIN
  version_id := CASE WHEN TG_OP = 'DELETE' THEN OLD."phien_ban_rubric_id" ELSE NEW."phien_ban_rubric_id" END;
  SELECT "trang_thai" INTO version_status FROM "phien_ban_rubric" WHERE "id" = version_id FOR SHARE;

  IF TG_OP = 'UPDATE' AND NEW."phien_ban_rubric_id" IS DISTINCT FROM OLD."phien_ban_rubric_id" THEN
    RAISE EXCEPTION 'Không được chuyển tiêu chí sang phiên bản khác' USING ERRCODE = '23000';
  END IF;

  IF TG_OP = 'DELETE' THEN
    -- A published version that sessions already used must keep its criteria.
    IF version_status = 'PUBLISHED' AND EXISTS (SELECT 1 FROM "phien_phong_van" WHERE "phien_ban_rubric_id" = version_id) THEN
      RAISE EXCEPTION 'Không được xóa tiêu chí của rubric đã công bố và đã được dùng' USING ERRCODE = '23000';
    END IF;
    RETURN OLD;
  END IF;

  IF version_status IS DISTINCT FROM 'DRAFT' THEN
    RAISE EXCEPTION 'Chỉ được thêm hoặc sửa tiêu chí của phiên bản rubric ở trạng thái nháp' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_tieu_chi_giu BEFORE INSERT OR UPDATE OR DELETE ON "tieu_chi_rubric"
  FOR EACH ROW EXECUTE FUNCTION fn_tieu_chi_giu();

-- Deferred to COMMIT: a published version has at least one criterion and weights summing to exactly 1.
CREATE FUNCTION fn_rubric_tong() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE n integer; total numeric;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "phien_ban_rubric" WHERE "id" = NEW."id" AND "trang_thai" = 'PUBLISHED') THEN
    RETURN NULL;
  END IF;
  SELECT count(*), coalesce(sum("trong_so"), 0) INTO n, total FROM "tieu_chi_rubric" WHERE "phien_ban_rubric_id" = NEW."id";
  IF n = 0 OR total <> 1 THEN
    RAISE EXCEPTION 'Rubric công bố cần ít nhất một tiêu chí và tổng trọng số bằng 1 (hiện %)', total USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_rubric_tong AFTER INSERT OR UPDATE OF "trang_thai" ON "phien_ban_rubric"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW."trang_thai" = 'PUBLISHED')
  EXECUTE FUNCTION fn_rubric_tong();

-- ---------------------------------------------------------------------------
-- 4. CV files and confirmed snapshots
-- ---------------------------------------------------------------------------
CREATE FUNCTION fn_tep_cv_giu() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."nguoi_dung_id" IS DISTINCT FROM OLD."nguoi_dung_id"
     OR NEW."khoa_luu_tru" IS DISTINCT FROM OLD."khoa_luu_tru"
     OR NEW."ten_goc" IS DISTINCT FROM OLD."ten_goc"
     OR NEW."dinh_dang" IS DISTINCT FROM OLD."dinh_dang"
     OR NEW."dung_luong_byte" IS DISTINCT FROM OLD."dung_luong_byte"
     OR NEW."dong_y_at" IS DISTINCT FROM OLD."dong_y_at" THEN
    RAISE EXCEPTION 'Chủ sở hữu, khóa tệp và bằng chứng đồng ý của CV là bất biến' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_tep_cv_giu BEFORE UPDATE ON "tep_cv"
  FOR EACH ROW EXECUTE FUNCTION fn_tep_cv_giu();

CREATE FUNCTION fn_cv_xac_nhan() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "tep_cv" WHERE "id" = NEW."tep_cv_id" AND "trang_thai" = 'ANALYZED' AND "da_xoa_tep_at" IS NULL) THEN
    RAISE EXCEPTION 'Chỉ xác nhận CV đã phân tích và còn tệp' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_cv_xac_nhan BEFORE INSERT ON "cv_xac_nhan"
  FOR EACH ROW EXECUTE FUNCTION fn_cv_xac_nhan();
CREATE TRIGGER trg_cv_xac_nhan_bat_bien BEFORE UPDATE ON "cv_xac_nhan"
  FOR EACH ROW EXECUTE FUNCTION fn_bat_bien();

-- ---------------------------------------------------------------------------
-- 5. Interview session lifecycle (clock values are assigned by the server)
-- ---------------------------------------------------------------------------
CREATE FUNCTION fn_phien_chuyen_trang_thai() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."trang_thai" = 'COMPLETED' THEN
    RAISE EXCEPTION 'Phiên đã kết thúc không được thay đổi' USING ERRCODE = '23000';
  END IF;

  IF ROW(NEW."nguoi_dung_id", NEW."chu_de_id", NEW."vi_tri_id", NEW."ten_chu_de_snapshot", NEW."ten_vi_tri_snapshot",
         NEW."do_kho", NEW."thoi_luong_phut", NEW."cv_xac_nhan_id", NEW."khao_sat_xac_nhan_id", NEW."quyen_goi_id",
         NEW."gioi_han_goi_y_snapshot", NEW."phien_ban_rubric_id")
     IS DISTINCT FROM
     ROW(OLD."nguoi_dung_id", OLD."chu_de_id", OLD."vi_tri_id", OLD."ten_chu_de_snapshot", OLD."ten_vi_tri_snapshot",
         OLD."do_kho", OLD."thoi_luong_phut", OLD."cv_xac_nhan_id", OLD."khao_sat_xac_nhan_id", OLD."quyen_goi_id",
         OLD."gioi_han_goi_y_snapshot", OLD."phien_ban_rubric_id") THEN
    RAISE EXCEPTION 'Cấu hình đã chốt của phiên là bất biến' USING ERRCODE = '23000';
  END IF;

  IF NEW."trang_thai" = OLD."trang_thai" THEN
    IF NEW."bat_dau_at" IS DISTINCT FROM OLD."bat_dau_at" OR NEW."het_han_at" IS DISTINCT FROM OLD."het_han_at"
       OR NEW."ket_thuc_at" IS DISTINCT FROM OLD."ket_thuc_at" OR NEW."ly_do_ket_thuc" IS DISTINCT FROM OLD."ly_do_ket_thuc" THEN
      RAISE EXCEPTION 'Không được đổi đồng hồ của phiên đang ở cùng trạng thái' USING ERRCODE = '23000';
    END IF;
  ELSIF OLD."trang_thai" = 'READY' AND NEW."trang_thai" = 'ACTIVE' THEN
    NEW."bat_dau_at" := clock_timestamp();
    NEW."het_han_at" := NEW."bat_dau_at" + NEW."thoi_luong_phut" * interval '1 minute';
    NEW."ket_thuc_at" := NULL;
    NEW."ly_do_ket_thuc" := NULL;
  ELSIF OLD."trang_thai" = 'ACTIVE' AND NEW."trang_thai" = 'COMPLETED' THEN
    NEW."bat_dau_at" := OLD."bat_dau_at";
    NEW."het_han_at" := OLD."het_han_at";
    NEW."ket_thuc_at" := LEAST(clock_timestamp(), OLD."het_han_at");
  ELSE
    RAISE EXCEPTION 'Chỉ được chuyển READY -> ACTIVE -> COMPLETED (% -> %)', OLD."trang_thai", NEW."trang_thai" USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_phien_chuyen_trang_thai BEFORE UPDATE ON "phien_phong_van"
  FOR EACH ROW EXECUTE FUNCTION fn_phien_chuyen_trang_thai();

-- Deferred to COMMIT: starting a session must have consumed exactly the interview turn in the same transaction.
CREATE FUNCTION fn_phien_ghi_luot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "luot_phong_van" WHERE "phien_id" = NEW."id") THEN
    RAISE EXCEPTION 'Phiên bắt đầu phải ghi một lượt phỏng vấn trong cùng giao dịch' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_phien_ghi_luot AFTER UPDATE OF "trang_thai" ON "phien_phong_van"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (OLD."trang_thai" = 'READY' AND NEW."trang_thai" = 'ACTIVE')
  EXECUTE FUNCTION fn_phien_ghi_luot();

-- Usage ledger: only for an ACTIVE session, under a lock on the entitlement, never beyond its limit.
CREATE FUNCTION fn_luot_kiem_tra() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s record; max_turns integer; ends timestamptz;
BEGIN
  SELECT "trang_thai", "quyen_goi_id" INTO s FROM "phien_phong_van" WHERE "id" = NEW."phien_id";
  IF s."trang_thai" IS DISTINCT FROM 'ACTIVE' OR s."quyen_goi_id" IS DISTINCT FROM NEW."quyen_goi_id" THEN
    RAISE EXCEPTION 'Lượt phỏng vấn chỉ được ghi cho phiên đang hoạt động và đúng kỳ quyền' USING ERRCODE = '23000';
  END IF;

  SELECT "gioi_han_phien", "ket_thuc_at" INTO max_turns, ends FROM "quyen_su_dung_goi" WHERE "id" = NEW."quyen_goi_id" FOR UPDATE;
  IF ends IS NOT NULL AND ends <= clock_timestamp() THEN
    RAISE EXCEPTION 'Kỳ quyền sử dụng đã hết hạn' USING ERRCODE = '23000';
  END IF;
  IF max_turns IS NOT NULL AND (SELECT count(*) FROM "luot_phong_van" WHERE "quyen_goi_id" = NEW."quyen_goi_id") >= max_turns THEN
    RAISE EXCEPTION 'Đã hết lượt phỏng vấn của kỳ quyền' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_luot_kiem_tra BEFORE INSERT ON "luot_phong_van"
  FOR EACH ROW EXECUTE FUNCTION fn_luot_kiem_tra();
CREATE TRIGGER trg_luot_bat_bien BEFORE UPDATE ON "luot_phong_van"
  FOR EACH ROW EXECUTE FUNCTION fn_bat_bien();

-- ---------------------------------------------------------------------------
-- 6. Transcript: ordered, same-session, append-only
-- ---------------------------------------------------------------------------
CREATE FUNCTION fn_ban_ghi_them() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s record;
BEGIN
  SELECT "trang_thai", "het_han_at" INTO s FROM "phien_phong_van" WHERE "id" = NEW."phien_id";
  IF s."trang_thai" IS DISTINCT FROM 'ACTIVE' OR s."het_han_at" <= clock_timestamp() THEN
    RAISE EXCEPTION 'Chỉ ghi hội thoại cho phiên đang hoạt động còn giờ' USING ERRCODE = '23000';
  END IF;
  IF NEW."thu_tu" <> coalesce((SELECT max("thu_tu") FROM "ban_ghi_hoi_thoai" WHERE "phien_id" = NEW."phien_id"), 0) + 1 THEN
    RAISE EXCEPTION 'Số thứ tự hội thoại phải nối tiếp' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_ban_ghi_them BEFORE INSERT ON "ban_ghi_hoi_thoai"
  FOR EACH ROW EXECUTE FUNCTION fn_ban_ghi_them();
CREATE TRIGGER trg_ban_ghi_bat_bien BEFORE UPDATE ON "ban_ghi_hoi_thoai"
  FOR EACH ROW EXECUTE FUNCTION fn_bat_bien();

-- Deferred to COMMIT: each transcript row has exactly one detail row, of the matching kind.
CREATE FUNCTION fn_ban_ghi_du_phan_kieu() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE total integer; matching integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "ban_ghi_hoi_thoai" WHERE "id" = NEW."id") THEN
    RETURN NULL;
  END IF;
  SELECT (SELECT count(*) FROM "cau_hoi_phien" WHERE "id" = NEW."id")
       + (SELECT count(*) FROM "cau_tra_loi" WHERE "id" = NEW."id")
       + (SELECT count(*) FROM "goi_y" WHERE "id" = NEW."id")
       + (SELECT count(*) FROM "phan_hoi_ai" WHERE "id" = NEW."id") INTO total;
  SELECT CASE NEW."loai"
           WHEN 'QUESTION' THEN (SELECT count(*) FROM "cau_hoi_phien" WHERE "id" = NEW."id")
           WHEN 'ANSWER' THEN (SELECT count(*) FROM "cau_tra_loi" WHERE "id" = NEW."id")
           WHEN 'HINT' THEN (SELECT count(*) FROM "goi_y" WHERE "id" = NEW."id")
           ELSE (SELECT count(*) FROM "phan_hoi_ai" WHERE "id" = NEW."id")
         END INTO matching;
  IF total <> 1 OR matching <> 1 THEN
    RAISE EXCEPTION 'Mỗi dòng hội thoại phải có đúng một phân kiểu khớp loại %', NEW."loai" USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_ban_ghi_du_phan_kieu AFTER INSERT ON "ban_ghi_hoi_thoai"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION fn_ban_ghi_du_phan_kieu();

-- Detail rows: the base row has the right type, prompt purpose matches, references stay inside the session and look back.
CREATE FUNCTION fn_phan_kieu() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  expected_type text := TG_ARGV[0];
  expected_purpose text := TG_ARGV[1];
  ref_column text := TG_ARGV[2];
  me record; ref_id uuid; ref record; purpose text; problem_status text;
BEGIN
  SELECT "phien_id", "thu_tu", "loai" INTO me FROM "ban_ghi_hoi_thoai" WHERE "id" = NEW."id";
  IF me."loai" IS DISTINCT FROM expected_type THEN
    RAISE EXCEPTION 'Dòng hội thoại phải có loại %', expected_type USING ERRCODE = '23000';
  END IF;

  IF expected_purpose <> '' THEN
    SELECT t."muc_dich" INTO purpose
      FROM "phien_ban_prompt" v JOIN "prompt_template" t ON t."id" = v."prompt_id"
     WHERE v."id" = (to_jsonb(NEW) ->> 'phien_ban_prompt_id')::uuid;
    IF purpose IS DISTINCT FROM expected_purpose THEN
      RAISE EXCEPTION 'Phiên bản prompt phải thuộc mục đích %', expected_purpose USING ERRCODE = '23000';
    END IF;
  END IF;

  IF ref_column <> '' THEN
    ref_id := (to_jsonb(NEW) ->> ref_column)::uuid;
    SELECT "phien_id", "thu_tu", "loai" INTO ref FROM "ban_ghi_hoi_thoai" WHERE "id" = ref_id;
    IF ref."phien_id" IS DISTINCT FROM me."phien_id" OR ref."thu_tu" >= me."thu_tu" OR ref."loai" IS DISTINCT FROM TG_ARGV[3] THEN
      RAISE EXCEPTION 'Bản ghi tham chiếu phải cùng phiên và đứng trước' USING ERRCODE = '23000';
    END IF;
  END IF;

  IF TG_TABLE_NAME = 'cau_hoi_phien' AND (to_jsonb(NEW) ->> 'bai_toan_id') IS NOT NULL THEN
    SELECT "trang_thai" INTO problem_status FROM "bai_toan" WHERE "id" = (to_jsonb(NEW) ->> 'bai_toan_id')::uuid;
    IF problem_status IS DISTINCT FROM 'PUBLISHED' THEN
      RAISE EXCEPTION 'Chỉ dùng bài toán đã công khai cho câu hỏi' USING ERRCODE = '23000';
    END IF;
  END IF;

  RETURN NEW;
END $$;
CREATE TRIGGER trg_cau_hoi_phan_kieu BEFORE INSERT ON "cau_hoi_phien"
  FOR EACH ROW EXECUTE FUNCTION fn_phan_kieu('QUESTION', 'INTERVIEW', '', '');
CREATE TRIGGER trg_cau_tra_loi_phan_kieu BEFORE INSERT ON "cau_tra_loi"
  FOR EACH ROW EXECUTE FUNCTION fn_phan_kieu('ANSWER', '', 'cau_hoi_id', 'QUESTION');
CREATE TRIGGER trg_goi_y_phan_kieu BEFORE INSERT ON "goi_y"
  FOR EACH ROW EXECUTE FUNCTION fn_phan_kieu('HINT', 'HINT', 'cau_hoi_id', 'QUESTION');
CREATE TRIGGER trg_phan_hoi_ai_phan_kieu BEFORE INSERT ON "phan_hoi_ai"
  FOR EACH ROW EXECUTE FUNCTION fn_phan_kieu('FEEDBACK', 'FEEDBACK', 'cau_tra_loi_id', 'ANSWER');

-- Hints are counted from the saved rows against the limit frozen on the session; no separate counter exists.
CREATE FUNCTION fn_goi_y_han_muc() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE session_id uuid; max_hints integer;
BEGIN
  SELECT b."phien_id", s."gioi_han_goi_y_snapshot" INTO session_id, max_hints
    FROM "ban_ghi_hoi_thoai" b JOIN "phien_phong_van" s ON s."id" = b."phien_id" WHERE b."id" = NEW."id";
  IF max_hints IS NOT NULL AND (
       SELECT count(*) FROM "goi_y" g JOIN "ban_ghi_hoi_thoai" e ON e."id" = g."id" WHERE e."phien_id" = session_id
     ) >= max_hints THEN
    RAISE EXCEPTION 'Đã dùng hết số gợi ý của phiên' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_goi_y_han_muc BEFORE INSERT ON "goi_y"
  FOR EACH ROW EXECUTE FUNCTION fn_goi_y_han_muc();

CREATE TRIGGER trg_cau_hoi_bat_bien BEFORE UPDATE ON "cau_hoi_phien" FOR EACH ROW EXECUTE FUNCTION fn_bat_bien();
CREATE TRIGGER trg_cau_tra_loi_bat_bien BEFORE UPDATE ON "cau_tra_loi" FOR EACH ROW EXECUTE FUNCTION fn_bat_bien();
CREATE TRIGGER trg_goi_y_bat_bien BEFORE UPDATE ON "goi_y" FOR EACH ROW EXECUTE FUNCTION fn_bat_bien();
CREATE TRIGGER trg_phan_hoi_ai_bat_bien BEFORE UPDATE ON "phan_hoi_ai" FOR EACH ROW EXECUTE FUNCTION fn_bat_bien();

-- ---------------------------------------------------------------------------
-- 7. Code execution
-- ---------------------------------------------------------------------------
CREATE FUNCTION fn_chay_code() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE q record; sess record; a record;
BEGIN
  SELECT "loai_cau_hoi" INTO q FROM "cau_hoi_phien" WHERE "id" = NEW."cau_hoi_id";
  IF q."loai_cau_hoi" IS DISTINCT FROM 'CODE' THEN
    RAISE EXCEPTION 'Chỉ chạy mã cho câu hỏi lập trình' USING ERRCODE = '23000';
  END IF;
  IF NEW."trang_thai" NOT IN ('QUEUED', 'RUNNING') THEN
    RAISE EXCEPTION 'Lần chạy mới phải ở trạng thái QUEUED hoặc RUNNING' USING ERRCODE = '23000';
  END IF;

  SELECT x."trang_thai", x."het_han_at" INTO sess
    FROM "ban_ghi_hoi_thoai" b JOIN "phien_phong_van" x ON x."id" = b."phien_id" WHERE b."id" = NEW."cau_hoi_id";
  IF NEW."muc_dich" = 'SAMPLE' AND (sess."trang_thai" IS DISTINCT FROM 'ACTIVE' OR sess."het_han_at" <= clock_timestamp()) THEN
    RAISE EXCEPTION 'Chạy thử chỉ được thực hiện khi phiên đang hoạt động còn giờ' USING ERRCODE = '23000';
  END IF;
  IF NEW."muc_dich" = 'FINAL' AND sess."trang_thai" IS DISTINCT FROM 'COMPLETED' THEN
    RAISE EXCEPTION 'Chạy chấm chỉ được thực hiện sau khi phiên kết thúc' USING ERRCODE = '23000';
  END IF;

  IF NEW."cau_tra_loi_id" IS NOT NULL THEN
    SELECT "cau_hoi_id", "ma_nguon", "ngon_ngu", "phien_ban_runtime" INTO a FROM "cau_tra_loi" WHERE "id" = NEW."cau_tra_loi_id";
    IF a."cau_hoi_id" IS DISTINCT FROM NEW."cau_hoi_id" OR a."ma_nguon" IS DISTINCT FROM NEW."ma_nguon_snapshot"
       OR a."ngon_ngu" IS DISTINCT FROM NEW."ngon_ngu" OR a."phien_ban_runtime" IS DISTINCT FROM NEW."phien_ban_runtime" THEN
      RAISE EXCEPTION 'Mã, ngôn ngữ và runtime của lần chạy phải khớp câu trả lời đã nộp' USING ERRCODE = '23000';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_chay_code BEFORE INSERT ON "ket_qua_chay_code"
  FOR EACH ROW EXECUTE FUNCTION fn_chay_code();

CREATE FUNCTION fn_chay_giu() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."trang_thai" IN ('READY', 'FAILED') THEN
    RAISE EXCEPTION 'Lần chạy đã kết thúc không được thay đổi' USING ERRCODE = '23000';
  END IF;
  IF ROW(NEW."cau_hoi_id", NEW."cau_tra_loi_id", NEW."request_key", NEW."muc_dich", NEW."ma_nguon_snapshot", NEW."ngon_ngu", NEW."phien_ban_runtime")
     IS DISTINCT FROM
     ROW(OLD."cau_hoi_id", OLD."cau_tra_loi_id", OLD."request_key", OLD."muc_dich", OLD."ma_nguon_snapshot", OLD."ngon_ngu", OLD."phien_ban_runtime") THEN
    RAISE EXCEPTION 'Snapshot yêu cầu chạy mã là bất biến' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_chay_giu BEFORE UPDATE ON "ket_qua_chay_code"
  FOR EACH ROW EXECUTE FUNCTION fn_chay_giu();

-- Deferred to COMMIT: a READY run has at least one test result and none still queued.
CREATE FUNCTION fn_chay_du_test() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE n integer; queued integer;
BEGIN
  SELECT count(*), count(*) FILTER (WHERE "trang_thai" = 'QUEUED') INTO n, queued FROM "ket_qua_test_case" WHERE "ket_qua_chay_id" = NEW."id";
  IF n = 0 OR queued > 0 THEN
    RAISE EXCEPTION 'Lần chạy READY phải có ít nhất một test và không còn test đang chờ' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_chay_du_test AFTER INSERT OR UPDATE OF "trang_thai" ON "ket_qua_chay_code"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW."trang_thai" = 'READY')
  EXECUTE FUNCTION fn_chay_du_test();

CREATE FUNCTION fn_test_snapshot() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE run record; t record;
BEGIN
  SELECT r."muc_dich", r."trang_thai", c."bai_toan_id" INTO run
    FROM "ket_qua_chay_code" r JOIN "cau_hoi_phien" c ON c."id" = r."cau_hoi_id" WHERE r."id" = NEW."ket_qua_chay_id";
  IF run."trang_thai" NOT IN ('QUEUED', 'RUNNING') THEN
    RAISE EXCEPTION 'Chỉ thêm kết quả test khi lần chạy chưa kết thúc' USING ERRCODE = '23000';
  END IF;

  SELECT "bai_toan_id", "loai" INTO t FROM "test_case" WHERE "id" = NEW."test_case_id";
  IF t."bai_toan_id" IS DISTINCT FROM run."bai_toan_id" THEN
    RAISE EXCEPTION 'Test case phải thuộc bài toán của câu hỏi' USING ERRCODE = '23000';
  END IF;
  IF run."muc_dich" = 'SAMPLE' AND t."loai" <> 'SAMPLE' THEN
    RAISE EXCEPTION 'Lần chạy thử không được dùng Test Case ẩn' USING ERRCODE = '23000';
  END IF;
  IF NEW."loai_snapshot" IS DISTINCT FROM t."loai" THEN
    RAISE EXCEPTION 'Loại Test Case đã chụp phải khớp Test Case gốc' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_test_snapshot BEFORE INSERT ON "ket_qua_test_case"
  FOR EACH ROW EXECUTE FUNCTION fn_test_snapshot();

CREATE FUNCTION fn_test_giu() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."trang_thai" <> 'QUEUED' THEN
    RAISE EXCEPTION 'Kết quả test đã kết thúc không được thay đổi' USING ERRCODE = '23000';
  END IF;
  IF ROW(NEW."ket_qua_chay_id", NEW."test_case_id", NEW."thu_tu", NEW."loai_snapshot", NEW."dau_vao_snapshot", NEW."mong_doi_snapshot",
         NEW."gioi_han_ms_snapshot", NEW."gioi_han_kb_snapshot")
     IS DISTINCT FROM
     ROW(OLD."ket_qua_chay_id", OLD."test_case_id", OLD."thu_tu", OLD."loai_snapshot", OLD."dau_vao_snapshot", OLD."mong_doi_snapshot",
         OLD."gioi_han_ms_snapshot", OLD."gioi_han_kb_snapshot") THEN
    RAISE EXCEPTION 'Snapshot Test Case là bất biến' USING ERRCODE = '23000';
  END IF;
  IF (SELECT "trang_thai" FROM "ket_qua_chay_code" WHERE "id" = OLD."ket_qua_chay_id") NOT IN ('QUEUED', 'RUNNING') THEN
    RAISE EXCEPTION 'Lần chạy đã kết thúc không nhận thêm kết quả' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_test_giu BEFORE UPDATE ON "ket_qua_test_case"
  FOR EACH ROW EXECUTE FUNCTION fn_test_giu();

-- ---------------------------------------------------------------------------
-- 8. Evaluation reports and scores
-- ---------------------------------------------------------------------------
CREATE FUNCTION fn_bao_cao_tao() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE session_status text; purpose text;
BEGIN
  SELECT "trang_thai" INTO session_status FROM "phien_phong_van" WHERE "id" = NEW."phien_id";
  IF session_status IS DISTINCT FROM 'COMPLETED' OR NEW."trang_thai" <> 'PENDING' THEN
    RAISE EXCEPTION 'Báo cáo chỉ được tạo ở trạng thái PENDING sau khi phiên kết thúc' USING ERRCODE = '23000';
  END IF;
  SELECT t."muc_dich" INTO purpose FROM "phien_ban_prompt" v JOIN "prompt_template" t ON t."id" = v."prompt_id" WHERE v."id" = NEW."phien_ban_prompt_id";
  IF purpose IS DISTINCT FROM 'EVALUATION' THEN
    RAISE EXCEPTION 'Báo cáo phải dùng prompt mục đích EVALUATION' USING ERRCODE = '23000';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_bao_cao BEFORE INSERT ON "bao_cao_danh_gia"
  FOR EACH ROW EXECUTE FUNCTION fn_bao_cao_tao();

-- PENDING -> PROCESSING | FAILED; PROCESSING -> READY | FAILED; FAILED -> PROCESSING; READY is final.
-- The prompt version may only be re-pinned on the way into PROCESSING (a retry after an admin fixed the prompt).
CREATE FUNCTION fn_bao_cao_chuyen() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE purpose text;
BEGIN
  IF OLD."trang_thai" = 'READY' THEN
    RAISE EXCEPTION 'Báo cáo đã hoàn tất là bất biến' USING ERRCODE = '23000';
  END IF;
  IF NEW."phien_id" IS DISTINCT FROM OLD."phien_id" THEN
    RAISE EXCEPTION 'Không được đổi phiên của báo cáo' USING ERRCODE = '23000';
  END IF;
  IF NOT ((OLD."trang_thai" = 'PENDING' AND NEW."trang_thai" IN ('PROCESSING', 'FAILED'))
       OR (OLD."trang_thai" = 'PROCESSING' AND NEW."trang_thai" IN ('READY', 'FAILED'))
       OR (OLD."trang_thai" = 'FAILED' AND NEW."trang_thai" = 'PROCESSING')) THEN
    RAISE EXCEPTION 'Chuyển trạng thái báo cáo không hợp lệ (% -> %)', OLD."trang_thai", NEW."trang_thai" USING ERRCODE = '23000';
  END IF;
  IF NEW."phien_ban_prompt_id" IS DISTINCT FROM OLD."phien_ban_prompt_id" THEN
    IF NEW."trang_thai" <> 'PROCESSING' THEN
      RAISE EXCEPTION 'Phiên bản prompt của báo cáo chỉ được đổi khi bắt đầu xử lý' USING ERRCODE = '23000';
    END IF;
    SELECT t."muc_dich" INTO purpose FROM "phien_ban_prompt" v JOIN "prompt_template" t ON t."id" = v."prompt_id" WHERE v."id" = NEW."phien_ban_prompt_id";
    IF purpose IS DISTINCT FROM 'EVALUATION' THEN
      RAISE EXCEPTION 'Báo cáo phải dùng prompt mục đích EVALUATION' USING ERRCODE = '23000';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_bao_cao_chuyen BEFORE UPDATE ON "bao_cao_danh_gia"
  FOR EACH ROW EXECUTE FUNCTION fn_bao_cao_chuyen();

CREATE FUNCTION fn_diem_tieu_chi() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE report record; c record;
BEGIN
  SELECT r."trang_thai", s."phien_ban_rubric_id" INTO report
    FROM "bao_cao_danh_gia" r JOIN "phien_phong_van" s ON s."id" = r."phien_id" WHERE r."id" = NEW."bao_cao_id";
  IF report."trang_thai" IS DISTINCT FROM 'PROCESSING' THEN
    RAISE EXCEPTION 'Chỉ ghi điểm khi báo cáo đang được xử lý' USING ERRCODE = '23000';
  END IF;
  SELECT "phien_ban_rubric_id", "diem_toi_da" INTO c FROM "tieu_chi_rubric" WHERE "id" = NEW."tieu_chi_id";
  IF c."phien_ban_rubric_id" IS DISTINCT FROM report."phien_ban_rubric_id" THEN
    RAISE EXCEPTION 'Tiêu chí phải thuộc rubric đã gắn cho phiên' USING ERRCODE = '23000';
  END IF;
  IF NEW."diem" < 0 OR NEW."diem" > c."diem_toi_da" THEN
    RAISE EXCEPTION 'Điểm phải nằm trong khoảng từ 0 đến điểm tối đa của tiêu chí' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_diem_tieu_chi BEFORE INSERT ON "diem_tieu_chi"
  FOR EACH ROW EXECUTE FUNCTION fn_diem_tieu_chi();
CREATE TRIGGER trg_diem_tieu_chi_bat_bien BEFORE UPDATE ON "diem_tieu_chi"
  FOR EACH ROW EXECUTE FUNCTION fn_bat_bien();

-- Deferred to COMMIT: a READY report scores every criterion of the session's rubric and its total is
-- the weighted sum on a 100 scale (tolerance 0.0015 covers rounding of the stored 3-decimal value).
CREATE FUNCTION fn_bao_cao_day_du() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE needed integer; scored integer; expected numeric;
BEGIN
  SELECT count(c."id") INTO needed
    FROM "phien_phong_van" s JOIN "tieu_chi_rubric" c ON c."phien_ban_rubric_id" = s."phien_ban_rubric_id" WHERE s."id" = NEW."phien_id";
  SELECT count(*), coalesce(sum(d."diem" / c."diem_toi_da" * c."trong_so") * 100, 0) INTO scored, expected
    FROM "diem_tieu_chi" d JOIN "tieu_chi_rubric" c ON c."id" = d."tieu_chi_id" WHERE d."bao_cao_id" = NEW."id";
  IF needed = 0 OR scored <> needed OR abs(NEW."tong_diem" - expected) > 0.0015 THEN
    RAISE EXCEPTION 'Báo cáo READY phải đủ điểm mọi tiêu chí và tổng điểm khớp công thức (cần %, có %, tổng % so với %)',
      needed, scored, NEW."tong_diem", round(expected, 3) USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER trg_bao_cao_day_du AFTER INSERT OR UPDATE ON "bao_cao_danh_gia"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (NEW."trang_thai" = 'READY')
  EXECUTE FUNCTION fn_bao_cao_day_du();

-- ---------------------------------------------------------------------------
-- 9. Views that can only ever show SAMPLE test data (hidden cases never appear here)
-- ---------------------------------------------------------------------------
CREATE VIEW "v_test_case_mau" AS
  SELECT "id", "bai_toan_id", "thu_tu", "dau_vao", "ket_qua_mong_doi", "gioi_han_ms", "gioi_han_kb"
    FROM "test_case" WHERE "loai" = 'SAMPLE';

CREATE VIEW "v_ket_qua_test_case_mau" AS
  SELECT "id", "ket_qua_chay_id", "test_case_id", "thu_tu", "dau_vao_snapshot", "mong_doi_snapshot", "ket_qua_thuc_te",
         "trang_thai", "thoi_gian_ms", "bo_nho_kb"
    FROM "ket_qua_test_case" WHERE "loai_snapshot" = 'SAMPLE';

CREATE VIEW "v_ket_qua_chay_code_mau" AS
  SELECT r."id", r."cau_hoi_id", r."request_key", r."ngon_ngu", r."phien_ban_runtime", r."trang_thai", r."created_at", r."hoan_tat_at",
         count(t."id") AS "tong_so_test",
         count(t."id") FILTER (WHERE t."trang_thai" = 'PASS') AS "so_test_dat"
    FROM "ket_qua_chay_code" r LEFT JOIN "ket_qua_test_case" t ON t."ket_qua_chay_id" = r."id" AND t."loai_snapshot" = 'SAMPLE'
   WHERE r."muc_dich" = 'SAMPLE'
   GROUP BY r."id";
