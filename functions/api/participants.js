// Server function: /api/participants  (the hats in the sky)
//
// GET    -> [{ id, nr, role, region, pledges }]   (cached for 30 s; nr is the Beglier number)
// POST   -> { role, region, pledges?: [..], consent: true, turnstile? } => 201 { id, nr, role, region, pledges, deleteToken }
// DELETE -> { id, token } => 204   (the hat's votes go with it)
//
// No name and no IP address are stored with a hat, so nobody can pose as someone else.

import { ROLES, REGIONS, PLEDGES, json, sha256, randomToken, readBody, overLimit, turnstileOk, cachedGet } from '../../lib/server.js';

const MAX_PER_IP_PER_DAY = 25; // offices often share one connection; bots are stopped by Turnstile

export async function onRequestGet({ request, env }) {
  return cachedGet(request, 30, async () => {
    const { results } = await env.DB
      .prepare('SELECT id, nr, role, region, pledges FROM participants ORDER BY nr LIMIT 50000')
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
  // The next Beglier number is taken in the same statement, so two hats never share one.
  const [ins] = await env.DB.batch([
    env.DB.prepare('INSERT INTO participants (id, role, region, name, pledges, created_at, delete_hash, nr) ' +
                   'SELECT ?, ?, ?, ?, ?, ?, ?, COALESCE(MAX(nr), 0) + 1 FROM participants RETURNING nr')
      .bind(id, role, region, '', pledges, Date.now(), await sha256(deleteToken)),
    limit.count()
  ]);
  const nr = ins.results && ins.results[0] ? ins.results[0].nr : null;
  return json({ id, nr, role, region, pledges, deleteToken }, 201);
}

export async function onRequestDelete({ request, env }) {
  const body = await readBody(request);
  if (!body || typeof body.id !== 'string' || typeof body.token !== 'string') return json({ error: 'bad_request' }, 400);
  const res = await env.DB
    .prepare('DELETE FROM participants WHERE id = ? AND delete_hash = ?')
    .bind(body.id, await sha256(body.token))
    .run();
  if (!res.meta || res.meta.changes === 0) return json({ error: 'not_found' }, 404);
  await env.DB.prepare('DELETE FROM hat_votes WHERE hat_id = ?').bind(body.id).run();
  return new Response(null, { status: 204 });
}
