// Server function: /api/register  (the Hat register)
//
// GET  -> text/csv: seq,day,nr,event,key,prev,hash   (cached for 60 s)
// POST -> { id, token, key } => 201   links a public key to a hat that has none yet
//
// The register is append-only: a hat placed, a key linked, a hat removed. No role,
// region, name, time of day or IP address. Each line carries the hash of the line
// before it, so changing an old line breaks every hash after it. A GitHub Action
// publishes this file every night in register/hats.csv.
//
// hash = sha256 of "seq,day,nr,event,key,prev" (hex); prev of the first line = 64 zeros.

import { json, sha256, readBody, today, publicKeyOk, dropRegisterCache } from '../../lib/server.js';

export const GENESIS = '0'.repeat(64);

export async function onRequestGet({ request, env }) {
  const cache = caches.default;
  const url = new URL(request.url);
  const cacheKey = new Request(url.origin + url.pathname, { method: 'GET' });
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const { results } = await env.DB
    .prepare('SELECT seq, day, nr, event, key FROM register ORDER BY seq')
    .all();
  const lines = ['seq,day,nr,event,key,prev,hash'];
  let prev = GENESIS;
  for (const r of results) {
    const body = `${r.seq},${r.day},${r.nr},${r.event},${r.key},${prev}`;
    const hash = await sha256(body);
    lines.push(`${body},${hash}`);
    prev = hash;
  }
  const res = new Response(lines.join('\n') + '\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff'
    }
  });
  await cache.put(cacheKey, res.clone());
  return res;
}

// A hat placed before the register existed (or without a key) can link one key, once.
export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  if (!body || typeof body.id !== 'string' || typeof body.token !== 'string') return json({ error: 'bad_request' }, 400);
  const key = await publicKeyOk(body.key);
  if (!key) return json({ error: 'invalid_key' }, 400);

  const hat = await env.DB
    .prepare('SELECT nr FROM participants WHERE id = ? AND delete_hash = ?')
    .bind(body.id, await sha256(body.token))
    .first();
  if (!hat) return json({ error: 'not_found' }, 404);

  const res = await env.DB
    .prepare("INSERT INTO register (day, nr, event, key) SELECT ?, ?, 'key', ? " +
             "WHERE NOT EXISTS (SELECT 1 FROM register WHERE nr = ? AND key <> '')")
    .bind(today(), hat.nr, key, hat.nr)
    .run();
  if (!res.meta || res.meta.changes === 0) return json({ error: 'has_key' }, 409);
  await dropRegisterCache(request);
  return json({ nr: hat.nr }, 201);
}
