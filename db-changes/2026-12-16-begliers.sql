-- 2026-12-16: every hat gets a Beglier number, and hats can vote.
-- Run once on an existing database:
--   npx wrangler d1 execute beglium --local  --file db-changes/2026-12-16-begliers.sql
--   npx wrangler d1 execute beglium --remote --file db-changes/2026-12-16-begliers.sql

ALTER TABLE participants ADD COLUMN nr INTEGER;

-- Number the existing hats in the order they were placed.
UPDATE participants SET nr = (
  SELECT COUNT(*) FROM participants p2
  WHERE p2.created_at < participants.created_at
     OR (p2.created_at = participants.created_at AND p2.id <= participants.id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_participants_nr ON participants(nr);

CREATE TABLE IF NOT EXISTS hat_votes (
  question   TEXT NOT NULL,
  hat_id     TEXT NOT NULL,
  choice     TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (question, hat_id)
);
