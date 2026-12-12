// Server function: /api/poll  (the citizen poll)
//
// Each question has its own id; only answers to the current question are counted.
// Current question (since 2026-12-12): "Sire, people are fed up. Should an emergency brake be
// written into law: if the parties have no budget agreement after 60 days, a panel of citizens
// chosen by lot decides?"
// Previous question ids: "emergency-brake-60d", "sire-citizen-budget".
//
// GET    -> { total, yes, no, groups: { flanders: {yes, no}, wallonia: {...}, brussels: {...}, east_belgium: {...}, abroad: {...}, unknown: {...} } }
//           Totals only, never individual answers. Cached for 30 s.
// POST   -> { answer: 'yes'|'no', region?, turnstile? } => 201 { id, deleteToken }
// DELETE -> { id, token } => 204   (withdraw your answer)

import { REGIONS, json, sha256, randomToken, readBody, overLimit, turnstileOk, cachedGet } from '../../lib/server.js';

const MAX_PER_IP_PER_DAY = 50; // offices and households often share one connection
const QUESTION = 'sire-brake-in-law';
const GROUP = {
  antwerp: 'flanders', limburg: 'flanders', east_flanders: 'flanders', west_flanders: 'flanders', flemish_brabant: 'flanders',
  walloon_brabant: 'wallonia', hainaut: 'wallonia', liege: 'wallonia', luxembourg: 'wallonia', namur: 'wallonia',
  brussels: 'brussels', east_belgium: 'east_belgium', abroad: 'abroad'
};

export async function onRequestGet({ request, env }) {
  return cachedGet(request, 30, async () => {
    const { results } = await env.DB
      .prepare('SELECT region, answer, COUNT(*) AS n FROM votes WHERE question = ? GROUP BY region, answer')
      .bind(QUESTION)
      .all();
    const out = { total: 0, yes: 0, no: 0, groups: {} };
    for (const g of ['flanders', 'wallonia', 'brussels', 'east_belgium', 'abroad', 'unknown']) out.groups[g] = { yes: 0, no: 0 };
    for (const r of results) {
      const g = GROUP[r.region] || 'unknown';
      out.groups[g][r.answer] += r.n;
      out[r.answer] += r.n;
      out.total += r.n;
    }
    return out;
  });
}

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  if (!body) return json({ error: 'bad_request' }, 400);
  const answer = String(body.answer || '');
  const region = body.region ? String(body.region) : '';
  if (answer !== 'yes' && answer !== 'no') return json({ error: 'invalid' }, 400);
  if (region && !REGIONS.has(region)) return json({ error: 'invalid' }, 400);
  if (!(await turnstileOk(env, request, body.turnstile))) return json({ error: 'bot_check' }, 403);

  const limit = await overLimit(env, request, 'vote', MAX_PER_IP_PER_DAY);
  if (limit.limited) return json({ error: 'too_many' }, 429);

  const id = crypto.randomUUID();
  const deleteToken = randomToken();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO votes (id, question, answer, region, created_at, delete_hash) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, QUESTION, answer, region, Date.now(), await sha256(deleteToken)),
    limit.count()
  ]);
  return json({ id, deleteToken }, 201);
}

export async function onRequestDelete({ request, env }) {
  const body = await readBody(request);
  if (!body || typeof body.id !== 'string' || typeof body.token !== 'string') return json({ error: 'bad_request' }, 400);
  const res = await env.DB
    .prepare('DELETE FROM votes WHERE id = ? AND delete_hash = ?')
    .bind(body.id, await sha256(body.token))
    .run();
  if (!res.meta || res.meta.changes === 0) return json({ error: 'not_found' }, 404);
  return new Response(null, { status: 204 });
}
