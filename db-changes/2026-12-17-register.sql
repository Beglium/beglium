-- 2026-12-17: the Hat register (Hoedenregister).
-- An append-only list of what happened to each Begl number: a hat was placed,
-- a key was linked to it, or it was removed. Rows are never changed or deleted,
-- so a number is never given out twice and the published chain never changes.
-- Run once on an existing database:
--   npx wrangler d1 execute beglium --local  --file db-changes/2026-12-17-register.sql
--   npx wrangler d1 execute beglium --remote --file db-changes/2026-12-17-register.sql

CREATE TABLE IF NOT EXISTS register (
  seq   INTEGER PRIMARY KEY AUTOINCREMENT,
  day   TEXT NOT NULL,              -- YYYY-MM-DD (UTC); no time of day
  nr    INTEGER NOT NULL,
  event TEXT NOT NULL,              -- 'hat' | 'key' | 'removed'
  key   TEXT NOT NULL DEFAULT ''    -- public key (P-256, raw, base64url), for 'hat' and 'key'
);
CREATE INDEX IF NOT EXISTS idx_register_nr ON register(nr);

-- The register starts without gaps: the hats that exist today are numbered 1, 2, 3, ...
-- in their current order (numbers of hats removed before today are closed up).
-- Two steps, because nr has a unique index.
CREATE TABLE renumber AS SELECT id, ROW_NUMBER() OVER (ORDER BY nr) AS n FROM participants;
UPDATE participants SET nr = -nr;
UPDATE participants SET nr = (SELECT n FROM renumber WHERE renumber.id = participants.id);
DROP TABLE renumber;

-- The hats that exist today, in number order, on the day they were placed.
INSERT INTO register (day, nr, event, key)
  SELECT date(created_at / 1000, 'unixepoch'), nr, 'hat', '' FROM participants ORDER BY nr;
