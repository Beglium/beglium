// Shared helpers for the server functions in functions/api/.

export const ROLES = new Set(['public_sector', 'employee', 'employer', 'self_employed', 'student', 'retired', 'other']);
export const PLEDGES = new Set(['write_mp', 'share', 'poster', 'critique', 'draft']);
export const REGIONS = new Set(['antwerp', 'limburg', 'east_flanders', 'west_flanders', 'flemish_brabant', 'brussels', 'walloon_brabant', 'hainaut', 'liege', 'luxembourg', 'namur', 'east_belgium', 'abroad']);

export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', ...extra }
  });

export async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function randomToken(bytes = 24) {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function readBody(request) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > 4000) return null;
  const text = await request.text();
  if (text.length > 4000) return null;
  try { return JSON.parse(text); } catch { return null; }
}

// At most `max` times per day per connection, per kind of action (`scope`).
// Stores only a hash of (secret + scope + day + IP); previous days are deleted.
export async function overLimit(env, request, scope, max) {
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const key = await sha256((env.IP_SALT || '') + '|' + scope + '|' + day + '|' + ip);
  await env.DB.prepare('DELETE FROM ratelimit WHERE day < ?').bind(day).run();
  const row = await env.DB.prepare('SELECT count FROM ratelimit WHERE ip_hash = ? AND day = ?').bind(key, day).first();
  if (row && row.count >= max) return { limited: true };
  return {
    limited: false,
    count: () => env.DB
      .prepare('INSERT INTO ratelimit (ip_hash, day, count) VALUES (?, ?, 1) ON CONFLICT(ip_hash, day) DO UPDATE SET count = count + 1')
      .bind(key, day)
  };
}

// Turnstile bot check. Disabled as long as TURNSTILE_SECRET is not set.
export async function turnstileOk(env, request, token) {
  if (!env.TURNSTILE_SECRET) return true;
  if (!token || typeof token !== 'string' || token.length > 2048) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', token);
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) form.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const d = await r.json();
    return d.success === true;
  } catch {
    return false;
  }
}

// Keep read requests briefly in the cache, so a wave of visitors
// (or an attack) does not hit the database on every request.
export async function cachedGet(request, ttlSeconds, produce) {
  const cache = caches.default;
  const key = new Request(new URL(request.url).origin + new URL(request.url).pathname, { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;
  const res = json(await produce(), 200, { 'Cache-Control': 'public, max-age=' + ttlSeconds });
  await cache.put(key, res.clone());
  return res;
}

/* ---------- Begliers, milestones and votes ---------- */

// The first FOUNDING hats are "founding Begliers" (a golden band; honour, no extra say).
export const FOUNDING = 100;

// Milestone 1: TARGET Begliers, with at least PER_GEWEST from each of the three regions.
export const MILESTONE = { target: 100, perGewest: 10 };

export const GEWEST = {
  antwerp: 'flanders', limburg: 'flanders', east_flanders: 'flanders', west_flanders: 'flanders', flemish_brabant: 'flanders',
  brussels: 'brussels',
  walloon_brabant: 'wallonia', hainaut: 'wallonia', liege: 'wallonia', luxembourg: 'wallonia', namur: 'wallonia', east_belgium: 'wallonia'
};

export async function milestoneStatus(env) {
  const { results } = await env.DB.prepare('SELECT region, COUNT(*) AS n FROM participants GROUP BY region').all();
  const gewesten = { flanders: 0, wallonia: 0, brussels: 0 };
  let total = 0;
  for (const r of results) {
    total += r.n;
    const g = GEWEST[r.region];
    if (g) gewesten[g] += r.n;
  }
  const reached = total >= MILESTONE.target && Object.values(gewesten).every(n => n >= MILESTONE.perGewest);
  // The highest number ever given out (removed numbers are never given out again),
  // so the page can say how many golden bands are left.
  const top = await env.DB.prepare('SELECT MAX(COALESCE((SELECT MAX(nr) FROM participants), 0), COALESCE((SELECT MAX(nr) FROM register), 0)) AS n').first();
  return { target: MILESTONE.target, perGewest: MILESTONE.perGewest, total, gewesten, reached, issued: top ? top.n : 0 };
}

/* ---------- Hat register ---------- */

export const today = () => new Date().toISOString().slice(0, 10);

// A hat's public key: an ECDSA P-256 point, raw (65 bytes), base64url without padding.
// Returns the key if it is a valid point on the curve, else ''.
export async function publicKeyOk(key) {
  if (typeof key !== 'string' || !/^B[A-Za-z0-9_-]{86}$/.test(key)) return '';
  try {
    const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '='), c => c.charCodeAt(0));
    await crypto.subtle.importKey('raw', raw, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    return key;
  } catch {
    return '';
  }
}

// After a write to the register, drop the cached copy (in this data centre), so a new
// hat can make and check a proof right away. Elsewhere the cache expires within a minute.
export async function dropRegisterCache(request) {
  try { await caches.default.delete(new Request(new URL(request.url).origin + '/api/register', { method: 'GET' })); } catch { /* ignore */ }
}
