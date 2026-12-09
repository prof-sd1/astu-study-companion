ALTER TABLE agent_conversations
ADD COLUMN IF NOT EXISTS access_scope TEXT
NOT NULL DEFAULT 'legacy'
CHECK (access_scope IN ('legacy', 'student', 'admin'));
