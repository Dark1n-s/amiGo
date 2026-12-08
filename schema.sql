CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS bots (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  config_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_bots_owner_id ON bots(owner_id);

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  bot_id TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  visitor_label TEXT NOT NULL,
  visitor_contact TEXT,
  status TEXT NOT NULL DEFAULT 'bot',
  escalation_reason TEXT,
  messages_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (bot_id) REFERENCES bots(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_conversations_owner_status ON conversations(owner_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_bot_id ON conversations(bot_id);