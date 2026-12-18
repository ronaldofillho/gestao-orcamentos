-- Estrutura inicial dos dados de negócio. Aplicação ainda não conectada ao PostgreSQL.
-- Execute somente por um processo de migração controlado, nunca diretamente em produção sem revisão.
CREATE TABLE IF NOT EXISTS catalog_items (
  id uuid PRIMARY KEY,
  description varchar(200) NOT NULL CHECK (length(trim(description)) > 0),
  manufacturer varchar(120) NOT NULL DEFAULT '',
  model varchar(120) NOT NULL DEFAULT '',
  price_cents bigint NOT NULL CHECK (price_cents BETWEEN 0 AND 100000000000),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by text NOT NULL,
  updated_by text NOT NULL
);
CREATE INDEX IF NOT EXISTS catalog_description_idx ON catalog_items (description);
CREATE TABLE IF NOT EXISTS budget_counters (
  year integer PRIMARY KEY CHECK (year BETWEEN 2000 AND 9999),
  sequence bigint NOT NULL CHECK (sequence BETWEEN 1 AND 9007199254740991)
);
CREATE TABLE IF NOT EXISTS budgets (
  id uuid PRIMARY KEY,
  code text NOT NULL UNIQUE,
  identification varchar(200) NOT NULL CHECK (length(trim(identification)) > 0),
  project varchar(200) NOT NULL CHECK (length(trim(project)) > 0),
  responsible varchar(200) NOT NULL CHECK (length(trim(responsible)) > 0),
  status text NOT NULL CHECK (status IN ('RASCUNHO', 'EMITIDO')),
  current_version bigint NOT NULL DEFAULT 1 CHECK (current_version > 0),
  revision bigint NOT NULL DEFAULT 1 CHECK (revision > 0),
  lines jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(lines) = 'array' AND jsonb_array_length(lines) <= 100),
  subtotal_cents bigint NOT NULL DEFAULT 0 CHECK (subtotal_cents BETWEEN 0 AND 9007199254740991),
  additional_cents bigint NOT NULL DEFAULT 0 CHECK (additional_cents BETWEEN 0 AND 100000000000),
  total_cents bigint NOT NULL DEFAULT 0 CHECK (total_cents BETWEEN 0 AND 9007199254740991),
  issued_at timestamptz,
  issued_by text,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by text NOT NULL,
  updated_by text NOT NULL
);
CREATE INDEX IF NOT EXISTS budgets_created_at_idx ON budgets (created_at DESC);
CREATE TABLE IF NOT EXISTS budget_versions (
  budget_id uuid NOT NULL REFERENCES budgets(id) ON DELETE RESTRICT,
  number bigint NOT NULL CHECK (number > 0),
  snapshot jsonb NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
  issued_at timestamptz NOT NULL,
  issued_by text NOT NULL,
  PRIMARY KEY (budget_id, number)
);
