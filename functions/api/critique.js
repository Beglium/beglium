// Server function: /api/critique  (attacks on the proposals)
//
// GET  -> { brake, chamber, choices, general }   number of critiques per proposal (cached for 30 s)
// POST -> { proposal, text, turnstile? } => 201 { ok: true }
//
// Texts are read by the stewards to improve the drafts; they are never published as such.
// No name, no IP address is stored.

import { json, readBody, overLimit, turnstileOk, cachedGet } from '../../lib/server.js';

const PROPOSALS = ['brake', 'chamber', 'choices', 'general'];
const MIN_LEN = 10;
const MAX_LEN = 2000;
const MAX_PER_IP_PER_DAY = 10;

export async function onRequestGet({ request, env }) {
  return cachedGet(request, 30, async () => {
    const { results } = await env.DB
      .prepare('SELECT proposal, COUNT(*) AS n FROM critiques GROUP BY proposal')
      .all();
    const out = Object.fromEntries(PROPOSALS.map(p => [p, 0]));
    for (const r of results) if (r.proposal in out) out[r.proposal] = r.n;
    return out;
  });
}

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  if (!body) return json({ error: 'bad_request' }, 400);

  const proposal = String(body.proposal || '');
  // Collapse control characters (keep line breaks) and trim.
  const text = String(body.text || '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim();

  if (!PROPOSALS.includes(proposal)) return json({ error: 'invalid' }, 400);
  if (text.length < MIN_LEN || text.length > MAX_LEN) return json({ error: 'invalid_length' }, 400);
  if (!(await turnstileOk(env, request, body.turnstile))) return json({ error: 'bot_check' }, 403);

  const limit = await overLimit(env, request, 'critique', MAX_PER_IP_PER_DAY);
  if (limit.limited) return json({ error: 'too_many' }, 429);

  await env.DB.batch([
    env.DB.prepare('INSERT INTO critiques (id, proposal, text, created_at) VALUES (?, ?, ?, ?)')
      .bind(crypto.randomUUID(), proposal, text, Date.now()),
    limit.count()
  ]);
  return json({ ok: true }, 201);
}
