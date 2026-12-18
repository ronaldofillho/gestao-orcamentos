ALTER TABLE catalog_items ADD COLUMN category text CHECK (category IN ('Automação', 'Mecânica', 'Software'));
ALTER TABLE catalog_items ADD COLUMN unit text CHECK (unit IN ('peça', 'metro'));
ALTER TABLE catalog_items ADD COLUMN stock_controlled boolean NOT NULL DEFAULT false;
ALTER TABLE catalog_items ADD COLUMN image bytea;
ALTER TABLE catalog_items ADD COLUMN image_type text CHECK (image_type IN ('image/png', 'image/jpeg', 'image/webp'));
ALTER TABLE catalog_items ADD CONSTRAINT catalog_image_pair CHECK ((image IS NULL) = (image_type IS NULL));
CREATE TABLE stock_balances (
  item_id uuid PRIMARY KEY REFERENCES catalog_items(id),
  quantity_tenths bigint NOT NULL CHECK (quantity_tenths >= 0),
  reserved_tenths bigint NOT NULL DEFAULT 0 CHECK (reserved_tenths >= 0 AND reserved_tenths <= quantity_tenths)
);
CREATE TABLE stock_approvers (
  category text PRIMARY KEY CHECK (category IN ('Automação', 'Mecânica', 'Software')),
  user_id uuid NOT NULL REFERENCES app_users(id)
);
CREATE TABLE stock_reservations (
  id uuid PRIMARY KEY, item_id uuid NOT NULL REFERENCES catalog_items(id),
  budget_id uuid NOT NULL REFERENCES budgets(id), version bigint NOT NULL,
  remaining_tenths bigint NOT NULL CHECK (remaining_tenths >= 0),
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, created_by text NOT NULL,
  UNIQUE (budget_id, version, item_id)
);
CREATE TABLE stock_requests (
  id uuid PRIMARY KEY, item_id uuid NOT NULL REFERENCES catalog_items(id),
  reservation_id uuid REFERENCES stock_reservations(id), quantity_tenths bigint NOT NULL CHECK (quantity_tenths > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  requested_by uuid NOT NULL REFERENCES app_users(id), requested_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  decided_by uuid REFERENCES app_users(id), decided_at timestamptz
);
CREATE TABLE stock_movements (
  id uuid PRIMARY KEY, item_id uuid NOT NULL REFERENCES catalog_items(id),
  kind text NOT NULL CHECK (kind IN ('initial', 'entry', 'adjustment', 'withdrawal', 'reservation', 'release')),
  quantity_tenths bigint NOT NULL, reason text NOT NULL DEFAULT '',
  actor_id uuid NOT NULL REFERENCES app_users(id), created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  request_id uuid REFERENCES stock_requests(id), reservation_id uuid REFERENCES stock_reservations(id)
);
CREATE INDEX stock_movements_item_date_idx ON stock_movements (item_id, created_at DESC);
