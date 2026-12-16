-- Desafio DPI: base de cadastro central, PostgreSQL 15+.
-- Aplicar primeiro em banco de homologação isolado. Não contém dados reais.
-- Executar como proprietário do schema, via conexão exclusivamente de servidor.
BEGIN;
CREATE SCHEMA IF NOT EXISTS dpi_private;
REVOKE ALL ON SCHEMA dpi_private FROM PUBLIC;

CREATE TABLE IF NOT EXISTS dpi_private.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (
    email = lower(btrim(email)) AND length(email) BETWEEN 3 AND 254
    AND email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  ),
  nickname text NOT NULL CHECK (length(btrim(nickname)) BETWEEN 1 AND 80),
  role text NOT NULL CHECK (role IN ('academic','vet','dpi')),
  whatsapp text CHECK (whatsapp IS NULL OR whatsapp ~ '^[0-9]{10,13}$'),
  crmv text,
  uf text,
  email_verified_at timestamptz,
  privacy_version text NOT NULL CHECK (length(btrim(privacy_version)) > 0),
  privacy_ack_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz,
  CONSTRAINT dpi_professional_fields CHECK (
    (role = 'academic' AND crmv IS NULL AND uf IS NULL)
    OR (role IN ('vet','dpi') AND crmv IS NOT NULL AND uf IS NOT NULL
      AND crmv ~ '^[0-9]{1,20}$' AND uf IN (
        'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA',
        'PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'))
  )
);
CREATE TABLE IF NOT EXISTS dpi_private.player_sessions (
  token_hash bytea PRIMARY KEY CHECK (octet_length(token_hash) = 32),
  player_id uuid NOT NULL REFERENCES dpi_private.players(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS dpi_player_sessions_player_idx
  ON dpi_private.player_sessions(player_id);
CREATE INDEX IF NOT EXISTS dpi_players_created_idx
  ON dpi_private.players(created_at DESC, id);
-- Nenhum cliente/browser recebe uma role de banco ou uma conexão SQL.
ALTER TABLE dpi_private.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE dpi_private.player_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA dpi_private FROM PUBLIC;
COMMIT;
