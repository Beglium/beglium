// Server function: /api/participants  (the hats in the sky)
//
// GET    -> [{ id, role, region, pledges }]   (cached for 30 s; pledges is a comma-separated list)
// POST   -> { role, region, pledges?: [..], consent: true, turnstile? } => 201 { id, role, region, pledges, deleteToken }
// DELETE -> { id, token } => 204
//
// No name and no IP address are stored with a hat, so nobody can pose as someone else.

import { ROLES, REGIONS, PLEDGES, json, sha256, randomToken, readBody, overLimit, turnstileOk, cachedGet } from '../../lib/server.js';

const MAX_PER_IP_PER_DAY = 25; // offices often share one connection; bots are stopped by Turnstile

export async function onRequestGet({ request, env }) {
  return cachedGet(request, 30, async () => {
    const { results } = await env.DB
      .prepare('SELECT id, role, region, pledges FROM participants ORDER BY created_at LIMIT 50000')
      .all();
    return results;
  });
}

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  if (!body) return json({ error: 'bad_request' }, 400);

  const role = String(body.role || '');
  const region = String(body.region || '');

  const pledges = [...new Set(Array.isArray(body.pledges) ? body.pledges.map(String) : [])]
    .filter(p => PLEDGES.has(p)).join(',');

  if (body.consent !== true) return json({ error: 'consent_required' }, 400);
  if (!ROLES.has(role) || !REGIONS.has(region)) return json({ error: 'invalid' }, 400);
  if (!(await turnstileOk(env, request, body.turnstile))) return json({ error: 'bot_check' }, 403);

  const limit = await overLimit(env, request, 'hat', MAX_PER_IP_PER_DAY);
  if (limit.limited) return json({ error: 'too_many' }, 429);

  const id = crypto.randomUUID();
  const deleteToken = randomToken();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO participants (id, role, region, name, pledges, created_at, delete_hash) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, role, region, '', pledges, Date.now(), await sha256(deleteToken)),
    limit.count()
  ]);
  return json({ id, role, region, pledges, deleteToken }, 201);
}

export async function onRequestDelete({ request, env }) {
  const body = await readBody(request);
  if (!body || typeof body.id !== 'string' || typeof body.token !== 'string') return json({ error: 'bad_request' }, 400);
  const res = await env.DB
    .prepare('DELETE FROM participants WHERE id = ? AND delete_hash = ?')
    .bind(body.id, await sha256(body.token))
    .run();
  if (!res.meta || res.meta.changes === 0) return json({ error: 'not_found' }, 404);
  return new Response(null, { status: 204 });
}
