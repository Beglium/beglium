-- Beglium: hats in the sky
CREATE TABLE IF NOT EXISTS participants (
  id          TEXT PRIMARY KEY,
  role        TEXT NOT NULL,
  region      TEXT NOT NULL,
  name        TEXT NOT NULL DEFAULT '',
  pledges     TEXT NOT NULL DEFAULT '',   -- what the participant will do, e.g. 'write_mp,share'
  created_at  INTEGER NOT NULL,
  delete_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_participants_created ON participants(created_at);

-- Citizen poll: only the answer and (optionally) the region. No name, no IP.
CREATE TABLE IF NOT EXISTS votes (
  id          TEXT PRIMARY KEY,
  question    TEXT NOT NULL DEFAULT 'emergency-brake-60d',
  answer      TEXT NOT NULL CHECK (answer IN ('yes', 'no')),
  region      TEXT NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL,
  delete_hash TEXT NOT NULL
);

-- Critiques of the proposals: only the proposal and the text. No name, no IP.
-- Read by the stewards to improve the drafts; not published as such.
CREATE TABLE IF NOT EXISTS critiques (
  id          TEXT PRIMARY KEY,
  proposal    TEXT NOT NULL CHECK (proposal IN ('brake', 'chamber', 'choices', 'general')),
  text        TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);

-- Abuse limiting only; rows from previous days are deleted automatically.
CREATE TABLE IF NOT EXISTS ratelimit (
  ip_hash TEXT NOT NULL,
  day     TEXT NOT NULL,
  count   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (ip_hash, day)
);
