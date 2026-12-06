-- Key points carry match terms (aligned by index with y_chinh) so coverage of an answer is checked by the server, not guessed by the model.
ALTER TABLE "tri_thuc_cau_hoi" ADD COLUMN "tu_khoa" JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE "tri_thuc_cau_hoi" ADD CONSTRAINT "ck_tri_thuc_tu_khoa" CHECK (jsonb_typeof("tu_khoa") = 'array');

-- The reference frozen on a question is now structured (key points with terms, reference answer) instead of free text.
ALTER TABLE "cau_hoi_phien" DROP COLUMN "tham_chieu_snapshot";
ALTER TABLE "cau_hoi_phien" ADD COLUMN "tham_chieu_snapshot" JSONB;
