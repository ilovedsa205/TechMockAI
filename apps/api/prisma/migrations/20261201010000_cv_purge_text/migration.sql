-- Deleting a CV file also purges its extracted text and AI analysis (privacy, NFR06).
-- The row itself stays while confirmed snapshots reference it, so the two CHECKs that demand
-- the text for EXTRACTED/ANALYZED rows no longer apply once the file has been deleted.
ALTER TABLE "tep_cv"
  DROP CONSTRAINT "ck_tep_cv_extracted_text",
  DROP CONSTRAINT "ck_tep_cv_analyzed_data";

ALTER TABLE "tep_cv"
  ADD CONSTRAINT "ck_tep_cv_extracted_text"
    CHECK ("da_xoa_tep_at" IS NOT NULL OR "trang_thai" NOT IN ('EXTRACTED', 'ANALYZED') OR
           ("van_ban_trich_xuat" IS NOT NULL AND length(btrim("van_ban_trich_xuat")) > 0)),
  ADD CONSTRAINT "ck_tep_cv_analyzed_data"
    CHECK ("da_xoa_tep_at" IS NOT NULL OR "trang_thai" <> 'ANALYZED' OR
           ("van_ban_trich_xuat" IS NOT NULL AND "du_lieu_ai" IS NOT NULL AND "phien_ban_prompt_id" IS NOT NULL));

-- Rows whose file was deleted before this migration keep no text either.
UPDATE "tep_cv" SET "van_ban_trich_xuat" = NULL, "du_lieu_ai" = NULL WHERE "da_xoa_tep_at" IS NOT NULL;
