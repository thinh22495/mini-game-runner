-- ============================================================
-- Anti-cheat migration cho VHEC Runner
-- Chạy trong Supabase Dashboard → SQL Editor
-- ============================================================

-- 1. Xóa policy INSERT công khai (anon key không được INSERT trực tiếp nữa)
--    Mọi INSERT phải đi qua Edge Function submit-score (dùng service role key)
DROP POLICY IF EXISTS "public_insert" ON leaderboard;

-- 2. Sửa dữ liệu cũ không hợp lệ trước khi thêm constraint
UPDATE leaderboard SET year_reached = 1  WHERE year_reached IS NULL OR year_reached < 1;
UPDATE leaderboard SET year_reached = 10 WHERE year_reached > 10;
UPDATE leaderboard SET score = 0         WHERE score < 0;
UPDATE leaderboard SET score = 25000     WHERE score > 25000;

-- 3. Thêm DB-level CHECK constraints làm lớp bảo vệ cuối cùng
ALTER TABLE leaderboard DROP CONSTRAINT IF EXISTS score_range;
ALTER TABLE leaderboard DROP CONSTRAINT IF EXISTS year_range;
ALTER TABLE leaderboard
  ADD CONSTRAINT score_range CHECK (score >= 0 AND score <= 25000),
  ADD CONSTRAINT year_range  CHECK (year_reached >= 1 AND year_reached <= 10);

-- 3. (Tùy chọn) Verify RLS đang bật và chỉ còn policy read
-- SELECT * FROM pg_policies WHERE tablename = 'leaderboard';
-- Kết quả mong muốn: chỉ còn "public_read" (for select)

-- ============================================================
-- Sau khi chạy SQL trên, deploy Edge Function:
--   supabase functions deploy submit-score
-- ============================================================
