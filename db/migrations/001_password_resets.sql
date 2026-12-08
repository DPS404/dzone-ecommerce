-- Additive migration. Run only in the intended database, after checking current_database().
BEGIN;
CREATE TABLE IF NOT EXISTS password_resets (
 user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 token_hash text NOT NULL UNIQUE,
 password_version text NOT NULL,
 expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
COMMIT;
