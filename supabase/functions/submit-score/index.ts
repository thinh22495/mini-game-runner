import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Must match ANTI_CHEAT.SALT in js/config.js
const CLIENT_SALT      = 'vhec10y-2026';
const MAX_SCORE        = 25000;
const MIN_DURATION_MS  = 10_000;   // at least 10 seconds of play
const MAX_DURATION_MS  = 400_000;  // at most ~6.7 minutes
const MAX_PTS_PER_SEC  = 55;       // generous ceiling including combo bursts
const RATE_LIMIT_MIN   = 2;        // one submission per name per 2 minutes

const CORS_HEADERS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight (browser sends OPTIONS before POST)
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); }
  catch { return json({ error: 'Invalid JSON' }, 400); }

  const { name, role, score, rank_label, year_reached, game_duration_ms, token } = body as {
    name: string; role?: string; score: number; rank_label?: string;
    year_reached?: number; game_duration_ms: number; token: string;
  };

  // ── Debug: log received values ───────────────────────────
  console.log('[submit-score] received:', JSON.stringify({ name, score, game_duration_ms, tokenLen: token?.length }));

  // ── Field presence ────────────────────────────────────────
  if (!name || typeof score !== 'number' || !token || typeof game_duration_ms !== 'number') {
    console.log('[submit-score] FAIL field-presence:', { name: !!name, scoreType: typeof score, token: !!token, durType: typeof game_duration_ms });
    return json({ error: 'Missing required fields' }, 400);
  }

  // ── Score bounds ──────────────────────────────────────────
  if (score < 0 || score > MAX_SCORE) {
    console.log('[submit-score] FAIL score-bounds:', score);
    return json({ error: 'Score out of range' }, 400);
  }

  // ── Duration plausibility ─────────────────────────────────
  if (game_duration_ms < MIN_DURATION_MS || game_duration_ms > MAX_DURATION_MS) {
    console.log('[submit-score] FAIL duration:', game_duration_ms, 'min:', MIN_DURATION_MS, 'max:', MAX_DURATION_MS);
    return json({ error: 'Invalid game duration' }, 400);
  }

  // ── Score vs duration sanity check ────────────────────────
  const maxPossible = (game_duration_ms / 1000) * MAX_PTS_PER_SEC + 1000; // +1000 year-10 bonus
  if (score > maxPossible) {
    console.log('[submit-score] FAIL sanity:', score, '>', maxPossible);
    return json({ error: 'Score exceeds temporal possibility' }, 400);
  }

  // ── Token verification ────────────────────────────────────
  const msg = `${score}|${Math.floor(game_duration_ms)}|${String(name).toLowerCase().trim()}`;
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw', enc.encode(CLIENT_SALT),
    { name: 'HMAC', hash: 'SHA-256' },
    false, ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', keyMaterial, enc.encode(msg));
  const expectedToken = Array.from(new Uint8Array(sigBuf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);

  console.log('[submit-score] token check — msg:', msg, '| expected:', expectedToken, '| got:', token);
  if (token !== expectedToken) {
    return json({ error: 'Invalid token' }, 403);
  }

  // ── Supabase client (service role) ────────────────────────
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  // ── Rate limit: max 1 submission per name per RATE_LIMIT_MIN ──
  const since = new Date(Date.now() - RATE_LIMIT_MIN * 60_000).toISOString();
  const { count } = await supabase
    .from('leaderboard')
    .select('id', { count: 'exact', head: true })
    .eq('name', String(name))
    .gte('created_at', since);

  if (count && count > 0) {
    return json({ error: 'Rate limit: please wait before submitting again' }, 429);
  }

  // ── Insert (created_at set by DB default now()) ───────────
  const { error } = await supabase.from('leaderboard').insert({
    name:         String(name).slice(0, 50),
    role:         role ? String(role).slice(0, 50) : null,
    score,
    rank_label:   rank_label ? String(rank_label).slice(0, 50) : null,
    year_reached: typeof year_reached === 'number' ? Math.min(Math.max(year_reached, 1), 10) : 1,
    // created_at intentionally omitted — DB uses DEFAULT now()
  });

  if (error) {
    console.error('DB insert error:', error);
    return json({ error: 'Internal server error' }, 500);
  }

  return json({ ok: true }, 200);
});

function json(data: unknown, status: number) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}
