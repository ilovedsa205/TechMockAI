ALTER TABLE tai_khoan ALTER COLUMN mat_khau_hash DROP NOT NULL;
ALTER TABLE tai_khoan ADD COLUMN google_sub VARCHAR(255);
CREATE UNIQUE INDEX uq_tai_khoan_google_sub ON tai_khoan(google_sub);
ALTER TABLE tai_khoan ADD CONSTRAINT ck_tai_khoan_identity CHECK (mat_khau_hash IS NOT NULL OR google_sub IS NOT NULL);
