/** Applied in order, once each. Never edit a released entry: add a new one. Money is integer fils. */
export const MIGRATIONS: { id: string; sql: string }[] = [
  {
    id: "001_orders",
    sql: `
CREATE TABLE products (
  handle      text PRIMARY KEY,
  title       text NOT NULL,
  sku         text NOT NULL DEFAULT '',
  image       text,
  price_fils  integer CHECK (price_fils >= 0),
  compare_fils integer CHECK (compare_fils >= 0),
  available   boolean NOT NULL,
  -- NULL = not counted yet: only "available" decides. Set by the merchant, never by the catalog import.
  stock       integer CHECK (stock >= 0),
  reserved    integer NOT NULL DEFAULT 0 CHECK (reserved >= 0),
  CHECK (stock IS NULL OR reserved <= stock)
);
CREATE SEQUENCE order_number START 10001;
CREATE TABLE orders (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  number        text NOT NULL UNIQUE DEFAULT 'SV-' || nextval('order_number'),
  token         text NOT NULL UNIQUE,
  request_key   text NOT NULL UNIQUE,
  status        text NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending','confirmed','shipped','delivered','cancelled')),
  payment_method text NOT NULL DEFAULT 'cod' CHECK (payment_method IN ('cod')),
  payment_status text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','paid')),
  name          text NOT NULL,
  phone         text NOT NULL,
  emirate       text NOT NULL,
  address       text NOT NULL,
  notes         text NOT NULL DEFAULT '',
  currency      text NOT NULL DEFAULT 'AED',
  subtotal_fils integer NOT NULL CHECK (subtotal_fils >= 0),
  shipping_fils integer CHECK (shipping_fils >= 0), -- NULL until the store sets it
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_created ON orders (created_at DESC);
CREATE INDEX orders_phone ON orders (phone, created_at);
CREATE TABLE order_items (
  order_id   bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  handle     text NOT NULL,
  title      text NOT NULL,
  sku        text NOT NULL,
  image      text,
  unit_fils  integer NOT NULL CHECK (unit_fils >= 0),
  qty        integer NOT NULL CHECK (qty > 0),
  PRIMARY KEY (order_id, handle)
);`,
  },
  {
    id: "002_admin",
    sql: `
ALTER TABLE orders DROP CONSTRAINT orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending','confirmed','shipped','delivered','cancelled','returned'));
CREATE INDEX orders_status ON orders (status, created_at DESC);
CREATE TABLE order_events (
  id       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  what     text NOT NULL, -- a status, or 'paid'
  note     text NOT NULL DEFAULT '',
  at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_events_order ON order_events (order_id, id);
INSERT INTO order_events (order_id, what, at) SELECT id, 'pending', created_at FROM orders;
CREATE TABLE settings (
  one           boolean PRIMARY KEY DEFAULT true CHECK (one),
  shipping_fils integer CHECK (shipping_fils >= 0) -- NULL = agreed with the customer on confirmation
);
INSERT INTO settings DEFAULT VALUES;
CREATE TABLE admin_sessions (
  token_hash text PRIMARY KEY,
  credential text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE TABLE admin_login (
  one          boolean PRIMARY KEY DEFAULT true CHECK (one),
  fails        integer NOT NULL DEFAULT 0,
  locked_until timestamptz
);
INSERT INTO admin_login DEFAULT VALUES;`,
  },
  {
    id: "003_prices_reviews_push",
    sql: `
-- true = the merchant set the price here, so the catalog import leaves it alone
ALTER TABLE products ADD COLUMN price_set boolean NOT NULL DEFAULT false;
CREATE TABLE reviews (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id   bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  handle     text NOT NULL,
  rating     integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body       text NOT NULL DEFAULT '',
  status     text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, handle)
);
CREATE INDEX reviews_handle ON reviews (handle, status);
CREATE TABLE push_subscriptions (
  endpoint   text PRIMARY KEY,
  p256dh     text NOT NULL,
  auth       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE settings ADD COLUMN vapid_public text, ADD COLUMN vapid_private text;`,
  },
];
