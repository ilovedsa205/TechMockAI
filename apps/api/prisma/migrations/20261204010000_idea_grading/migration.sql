-- Idea-based grading: a curated question carries further valid ideas next to its key points, the idea check of an
-- answer is stored with its feedback, and a new prompt purpose lets a model judge ideas instead of keywords.
ALTER TABLE "tri_thuc_cau_hoi" ADD COLUMN "y_bo_sung" JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE "tri_thuc_cau_hoi" ADD CONSTRAINT "ck_tri_thuc_y_bo_sung" CHECK (jsonb_typeof("y_bo_sung") = 'array');

ALTER TABLE "phan_hoi_ai" ADD COLUMN "y_da_nhan" JSONB;
ALTER TABLE "phan_hoi_ai" ADD CONSTRAINT "ck_phan_hoi_ai_y_da_nhan" CHECK ("y_da_nhan" IS NULL OR jsonb_typeof("y_da_nhan") = 'object');

ALTER TABLE "prompt_template" DROP CONSTRAINT "ck_prompt_template_purpose";
ALTER TABLE "prompt_template"
  ADD CONSTRAINT "ck_prompt_template_purpose"
    CHECK ("muc_dich" IN (
      'INTERVIEW', 'HINT', 'FEEDBACK', 'EVALUATION',
      'REFACTOR', 'CONTENT', 'CV', 'QUESTIONNAIRE_ANALYSIS', 'ASSISTANT', 'GRADING'
    ));
