// Server function: /api/vote  (milestones, and the Begliers' vote on what comes next)
//
// GET  -> { milestone: { target, perGewest, total, gewesten: { flanders, wallonia, brussels }, reached },
//           vote: null | { id, open, options: [{ id, nl, fr, de }], counts: { optionId: n } } }   (cached for 30 s)
// POST -> { hat, token, choice } => 200 { question, choice }
//
// One hat, one vote. The token is the one the hat got when it was placed (the same that removes it),
// so only the device that placed a hat can vote with it. A vote can be changed while the vote is open.
// Only totals are published.

import { json, sha256, readBody, cachedGet, milestoneStatus } from '../../lib/server.js';

// The question opens once milestone 1 is reached. Its options are decided at that moment,
// so until then QUESTION stays null and the page shows milestone 2 as locked.
const QUESTION = null;

// For local testing only: VOTE_DEMO=1 in .dev.vars opens a sample question regardless of the milestone.
const DEMO_QUESTION = {
  id: 'demo',
  options: [
    { id: 'a', nl: 'Voorbeeldoptie A', fr: 'Option d\'exemple A', de: 'Beispieloption A' },
    { id: 'b', nl: 'Voorbeeldoptie B', fr: 'Option d\'exemple B', de: 'Beispieloption B' },
    { id: 'c', nl: 'Voorbeeldoptie C', fr: 'Option d\'exemple C', de: 'Beispieloption C' }
  ]
};

function question(env) {
  if (QUESTION) return { q: QUESTION, demo: false };
  if (env.VOTE_DEMO === '1') return { q: DEMO_QUESTION, demo: true };
  return null;
}

async function state(env) {
  const milestone = await milestoneStatus(env);
  const cur = question(env);
  if (!cur) return { milestone, vote: null };
  const { results } = await env.DB
    .prepare('SELECT choice, COUNT(*) AS n FROM hat_votes WHERE question = ? GROUP BY choice')
    .bind(cur.q.id).all();
  const counts = {};
  cur.q.options.forEach(o => { counts[o.id] = 0; });
  results.forEach(r => { if (r.choice in counts) counts[r.choice] = r.n; });
  return { milestone, vote: { id: cur.q.id, open: cur.demo || milestone.reached, options: cur.q.options, counts } };
}

export async function onRequestGet({ request, env }) {
  if (env.VOTE_DEMO === '1') return json(await state(env)); // no cache while testing
  return cachedGet(request, 30, () => state(env));
}

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  if (!body || typeof body.hat !== 'string' || typeof body.token !== 'string' || typeof body.choice !== 'string') {
    return json({ error: 'bad_request' }, 400);
  }
  const cur = question(env);
  if (!cur) return json({ error: 'no_vote' }, 409);
  if (!cur.q.options.some(o => o.id === body.choice)) return json({ error: 'invalid' }, 400);
  if (!cur.demo && !(await milestoneStatus(env)).reached) return json({ error: 'not_open' }, 409);

  const hat = await env.DB
    .prepare('SELECT id FROM participants WHERE id = ? AND delete_hash = ?')
    .bind(body.hat, await sha256(body.token)).first();
  if (!hat) return json({ error: 'no_hat' }, 403);

  await env.DB
    .prepare('INSERT INTO hat_votes (question, hat_id, choice, created_at) VALUES (?, ?, ?, ?) ' +
             'ON CONFLICT(question, hat_id) DO UPDATE SET choice = excluded.choice, created_at = excluded.created_at')
    .bind(cur.q.id, hat.id, body.choice, Date.now()).run();
  return json({ question: cur.q.id, choice: body.choice });
}
