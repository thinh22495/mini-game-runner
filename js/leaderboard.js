'use strict';

/**
 * Leaderboard – localStorage mặc định, Supabase khi được cấu hình.
 *
 * ── SUPABASE SETUP (để dùng cloud leaderboard khi deploy lên Vercel) ──
 *
 * 1. Tạo project tại https://supabase.com (miễn phí)
 * 2. Chạy SQL sau trong Supabase SQL Editor:
 *
 *    create table leaderboard (
 *      id         bigserial primary key,
 *      name       text    not null,
 *      role       text,
 *      score      integer not null default 0,
 *      rank_label text,
 *      year_reached integer default 1,
 *      created_at timestamptz default now()
 *    );
 *    alter table leaderboard enable row level security;
 *    create policy "public_read"   on leaderboard for select using (true);
 *    create policy "public_insert" on leaderboard for insert with check (true);
 *
 * 3. Copy Project URL và anon key từ Settings > API
 * 4. Điền vào 2 hằng số bên dưới:
 */
const SUPABASE_URL = 'https://jhkwcxejkdswcldbuzns.supabase.co'; // vd: 'https://abcxyz.supabase.co'
const SUPABASE_KEY = 'sb_publishable_VT-bcMqmBJhwz7aTemZM0Q_wpwkNESy'; // anon public key

// ─────────────────────────────────────────────────────────────
const Leaderboard = (() => {
  const LS_KEY   = 'vhec_leaderboard_v2';
  const MAX      = 20;
  const cloud    = () => SUPABASE_URL && SUPABASE_KEY;

  // ── LOCAL STORAGE ──────────────────────────────────────────
  function _lsGet() {
    try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); }
    catch { return []; }
  }

  function _lsSubmit(entry) {
    const list = [..._lsGet(), entry]
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX);
    localStorage.setItem(LS_KEY, JSON.stringify(list));
  }

  // ── SUPABASE ───────────────────────────────────────────────
  async function _cloudGet() {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/leaderboard?select=*&order=score.desc&limit=${MAX}`,
        { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
      );
      if (res.ok) return res.json();
    } catch {}
    return null; // fallback to local
  }

  async function _cloudSubmit(entry) {
    try {
      // Chỉ gửi các field có trong bảng — loại bỏ token, game_duration_ms, created_at
      const { name, role, score, rank_label, year_reached } = entry;
      await fetch(`${SUPABASE_URL}/rest/v1/leaderboard`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({ name, role, score, rank_label, year_reached }),
      });
    } catch {}
  }

  // ── PUBLIC API ─────────────────────────────────────────────
  async function getTop20() {
    if (cloud()) {
      const data = await _cloudGet();
      if (data) return data;
    }
    return _lsGet();
  }

  async function submit(entry) {
    const e = { ...entry, created_at: new Date().toISOString() };
    _lsSubmit(e);           // always save locally
    if (cloud()) await _cloudSubmit(e); // also push to cloud
  }

  function isCloudEnabled() { return !!cloud(); }

  return { getTop20, submit, isCloudEnabled };
})();
