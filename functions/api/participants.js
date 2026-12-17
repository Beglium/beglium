// Server function: /api/participants  (the hats in the sky)
//
// GET    -> [{ id, nr, role, region, pledges }]   (cached for 30 s; nr is the Beglier number)
// POST   -> { role, region, pledges?: [..], key?, consent: true, turnstile? } => 201 { id, nr, role, region, pledges, deleteToken }
// DELETE -> { id, token } => 204   (the hat's votes go with it)
//
// No name and no IP address are stored with a hat, so nobody can pose as someone else.
// Every placed and removed hat is also written to the Hat register (see register.js),
// which never forgets a number: the next number is one higher than any number ever given out.

import { ROLES, REGIONS, PLEDGES, json, sha256, randomToken, readBody, overLimit, turnstileOk, cachedGet, today, publicKeyOk, dropRegisterCache } from '../../lib/server.js';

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

  const key = body.key === undefined ? '' : await publicKeyOk(body.key);
  if (body.key !== undefined && !key) return json({ error: 'invalid_key' }, 400);

  const id = crypto.randomUUID();
  const deleteToken = randomToken();
  // The next Begl number is taken in the same transaction, from every number ever given out
  // (the register keeps removed ones), so two hats never share one and none is reused.
  const [ins] = await env.DB.batch([
    env.DB.prepare('INSERT INTO participants (id, role, region, name, pledges, created_at, delete_hash, nr) ' +
                   'SELECT ?, ?, ?, ?, ?, ?, ?, MAX(COALESCE((SELECT MAX(nr) FROM participants), 0), COALESCE((SELECT MAX(nr) FROM register), 0)) + 1 RETURNING nr')
      .bind(id, role, region, '', pledges, Date.now(), await sha256(deleteToken)),
    env.DB.prepare("INSERT INTO register (day, nr, event, key) SELECT ?, nr, 'hat', ? FROM participants WHERE id = ?")
      .bind(today(), key, id),
    limit.count()
  ]);
  const nr = ins.results && ins.results[0] ? ins.results[0].nr : null;
  await dropRegisterCache(request);
  return json({ id, nr, role, region, pledges, deleteToken }, 201);
}

export async function onRequestDelete({ request, env }) {
  const body = await readBody(request);
  if (!body || typeof body.id !== 'string' || typeof body.token !== 'string') return json({ error: 'bad_request' }, 400);
  const hash = await sha256(body.token);
  // The register keeps the number, marked as removed; the hat itself is deleted.
  const [, res] = await env.DB.batch([
    env.DB.prepare("INSERT INTO register (day, nr, event, key) SELECT ?, nr, 'removed', '' FROM participants WHERE id = ? AND delete_hash = ?")
      .bind(today(), body.id, hash),
    env.DB.prepare('DELETE FROM participants WHERE id = ? AND delete_hash = ?').bind(body.id, hash)
  ]);
  if (!res.meta || res.meta.changes === 0) return json({ error: 'not_found' }, 404);
  await env.DB.prepare('DELETE FROM hat_votes WHERE hat_id = ?').bind(body.id).run();
  await dropRegisterCache(request);
  return new Response(null, { status: 204 });
}
