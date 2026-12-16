-- Aplicar SOMENTE ao banco Preview antes do deploy. Operação aditiva.
DO $dpi$ BEGIN
ALTER TABLE dpi_private.players ADD COLUMN IF NOT EXISTS auth_user_id text;
CREATE UNIQUE INDEX IF NOT EXISTS dpi_players_auth_id_idx ON dpi_private.players(auth_user_id);
CREATE TABLE IF NOT EXISTS dpi_private.pending_player_sessions (
 token_hash bytea PRIMARY KEY CHECK (octet_length(token_hash)=32),
 auth_user_id text NOT NULL,
 email text NOT NULL CHECK(email=lower(btrim(email))),
 expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE dpi_private.pending_player_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON dpi_private.pending_player_sessions FROM PUBLIC;
END $dpi$;
