-- Magic-link tokens are stateless HMACs (email + timestamp + signature).
-- This table makes each one single-use: the verify route reserves the
-- token hash before using it, a second use hits the primary key.
CREATE TABLE IF NOT EXISTS magic_tokens (
  token_hash TEXT PRIMARY KEY,
  used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Only the service role (server) touches this table; RLS on with no policy
-- keeps anon and authenticated out.
ALTER TABLE magic_tokens ENABLE ROW LEVEL SECURITY;
