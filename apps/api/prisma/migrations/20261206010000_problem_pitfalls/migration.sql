-- Usual mistakes and edge cases of a coding problem, next to its hint ladder: a hint can point at the one that matches the candidate's code.
ALTER TABLE "bai_toan" ADD COLUMN "loi_thuong_gap" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
