CREATE TABLE ai_proposals (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_id  INTEGER NOT NULL REFERENCES ai_messages(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('profile','diet','routine')),
  payload     TEXT NOT NULL CHECK (json_valid(payload)),
  lines       TEXT NOT NULL CHECK (json_valid(lines)),
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','applied','dismissed')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX ai_proposals_message ON ai_proposals(message_id);
