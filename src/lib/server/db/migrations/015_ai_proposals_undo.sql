CREATE TABLE ai_proposals_new (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_id  INTEGER NOT NULL REFERENCES ai_messages(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('profile','diet','routine','meal','weight','workout')),
  payload     TEXT NOT NULL CHECK (json_valid(payload)),
  lines       TEXT NOT NULL CHECK (json_valid(lines)),
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','applied','dismissed','undone')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  undo        TEXT CHECK (undo IS NULL OR json_valid(undo))
);
INSERT INTO ai_proposals_new (id, user_id, message_id, kind, payload, lines, status, created_at)
  SELECT id, user_id, message_id, kind, payload, lines, status, created_at FROM ai_proposals;
DROP TABLE ai_proposals;
ALTER TABLE ai_proposals_new RENAME TO ai_proposals;
CREATE INDEX ai_proposals_message ON ai_proposals(message_id);
DROP TABLE IF EXISTS guidelines;
