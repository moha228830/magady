module.exports=[11375,a=>{"use strict";var b=a.i(50227),c=a.i(81848);let d=[{id:"001_orders",sql:`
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
);`},{id:"002_admin",sql:`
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
INSERT INTO admin_login DEFAULT VALUES;`},{id:"003_prices_reviews_push",sql:`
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
ALTER TABLE settings ADD COLUMN vapid_public text, ADD COLUMN vapid_private text;`},{id:"004_dashboard",sql:`
ALTER TABLE products ADD COLUMN hidden boolean NOT NULL DEFAULT false;
CREATE TABLE stock_moves (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  handle text NOT NULL REFERENCES products(handle) ON DELETE CASCADE,
  was    integer, -- NULL = it was not counted
  now    integer,
  why    text NOT NULL CHECK (why IN ('count','sheet','shipped','returned')),
  order_number text,
  at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stock_moves_handle ON stock_moves (handle, id DESC);

CREATE TABLE discounts (
  code      text PRIMARY KEY CHECK (code = upper(code)),
  kind      text NOT NULL CHECK (kind IN ('percent','fixed')),
  value     integer NOT NULL CHECK (value > 0),
  combines  boolean NOT NULL DEFAULT true,
  min_fils  integer NOT NULL DEFAULT 0 CHECK (min_fils >= 0),
  max_uses  integer CHECK (max_uses > 0),
  uses      integer NOT NULL DEFAULT 0 CHECK (uses >= 0),
  once      boolean NOT NULL DEFAULT false, -- one order per phone
  phone     text,                           -- only this customer
  ends_on   date,                           -- last day, in the store's time zone
  active    boolean NOT NULL DEFAULT true,
  note      text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (kind = 'fixed' OR value <= 90),
  CHECK (kind = 'percent' OR combines)
);
ALTER TABLE orders
  ADD COLUMN discount_code text,
  ADD COLUMN discount_fils integer NOT NULL DEFAULT 0,
  ADD CONSTRAINT orders_discount CHECK (discount_fils BETWEEN 0 AND subtotal_fils);

CREATE TABLE rescuers (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  status     text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  phone      text NOT NULL,
  form       jsonb NOT NULL,
  code       text REFERENCES discounts(code),
  note       text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);
CREATE UNIQUE INDEX rescuers_phone ON rescuers (phone) WHERE status IN ('pending','approved');

CREATE TABLE admin_log (
  id     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  what   text NOT NULL,
  target text NOT NULL DEFAULT '',
  detail text NOT NULL DEFAULT '',
  at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_log_what ON admin_log (what, id DESC);

CREATE TABLE rate_limits (
  key       text PRIMARY KEY,
  hits      integer NOT NULL,
  resets_at timestamptz NOT NULL
);
DROP TABLE admin_login; -- wrong passwords are counted per address in rate_limits now
ALTER TABLE admin_sessions
  ADD COLUMN device text NOT NULL DEFAULT '',
  ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();`},{id:"005_catalog_staff",sql:`
-- What the merchant wrote (src/domain/product.ts). NULL = shown as exported. Set: the catalog import leaves the texts alone.
ALTER TABLE products
  ADD COLUMN detail jsonb,
  ADD COLUMN added_at timestamptz; -- NULL = came with the catalog
CREATE TABLE collections (
  handle      text PRIMARY KEY,
  title       text NOT NULL,
  description text NOT NULL DEFAULT '', -- plain text
  image       text,
  added_at    timestamptz -- NULL = changes a collection of the catalog
);
CREATE TABLE media (
  id         text PRIMARY KEY, -- from the content, so the same picture is kept once
  type       text NOT NULL CHECK (type IN ('image/jpeg','image/png','image/webp')),
  bytes      bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE texts (
  slug       text PRIMARY KEY,
  body       text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE staff (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          text NOT NULL,
  email         text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  must_change   boolean NOT NULL DEFAULT true, -- still on the password the owner handed out
  role          text NOT NULL CHECK (role IN ('manager','orders','catalog')),
  active        boolean NOT NULL DEFAULT true,
  last_login    timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
-- NULL staff = the owner
ALTER TABLE admin_sessions ADD COLUMN staff_id bigint REFERENCES staff(id) ON DELETE CASCADE;
ALTER TABLE push_subscriptions ADD COLUMN staff_id bigint REFERENCES staff(id) ON DELETE CASCADE;
ALTER TABLE admin_log ADD COLUMN who text NOT NULL DEFAULT '';
-- the owner's password when changed in the dashboard; counts only while ADMIN_PASSWORD_HASH is still the one it replaced
ALTER TABLE settings ADD COLUMN owner_hash text, ADD COLUMN owner_hash_over text;`},{id:"006_brand",sql:`
-- the look (src/domain/themes.ts) and how customers reach the store (src/domain/contacts.ts)
ALTER TABLE settings ADD COLUMN theme text NOT NULL DEFAULT 'cobalt', ADD COLUMN contacts jsonb NOT NULL DEFAULT '{}';
-- numbers given so far stay as they are
ALTER TABLE orders ALTER COLUMN number SET DEFAULT 'VS-' || nextval('order_number');`}];async function e(b){let{PGlite:c}=await a.A(19988),d=b?await c.create(b):await c.create();return{query:async(a,b)=>(await d.query(a,b)).rows,exec:a=>d.exec(a),tx:a=>d.transaction(b=>a({query:async(a,c)=>(await b.query(a,c)).rows})),close:()=>d.close()}}async function f(b){let{Pool:c}=await a.A(19208),d=new c({connectionString:b,max:10});return d.on("error",a=>console.error("postgres pool:",a.message)),{query:async(a,b)=>(await d.query(a,b)).rows,exec:a=>d.query(a),async tx(a){let b,c=await d.connect();try{await c.query("BEGIN");let b=await a({query:async(a,b)=>(await c.query(a,b)).rows});return await c.query("COMMIT"),b}catch(a){throw await c.query("ROLLBACK").catch(a=>b=a),a}finally{c.release(b)}},close:()=>d.end()}}async function g(a){await a.exec("CREATE TABLE IF NOT EXISTS migrations (id text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())");let b=new Set((await a.query("SELECT id FROM migrations")).map(a=>a.id));for(let c of d)b.has(c.id)||await a.exec(`BEGIN;SELECT pg_advisory_xact_lock(7261);${c.sql};INSERT INTO migrations (id) VALUES ('${c.id}');COMMIT;`)}async function h(a,b){for(let c=0;c<b.length;c+=2e3)await a.query(`INSERT INTO products (handle, title, sku, image, price_fils, compare_fils, available)
       SELECT * FROM jsonb_to_recordset($1::jsonb)
         AS r(handle text, title text, sku text, image text, price_fils int, compare_fils int, available boolean)
       ON CONFLICT (handle) DO UPDATE SET
         title = CASE WHEN products.detail IS NULL THEN EXCLUDED.title ELSE products.title END,
         sku = CASE WHEN products.detail IS NULL THEN EXCLUDED.sku ELSE products.sku END,
         image = CASE WHEN products.detail IS NULL THEN EXCLUDED.image ELSE products.image END,
         price_fils = CASE WHEN products.price_set THEN products.price_fils ELSE EXCLUDED.price_fils END,
         compare_fils = CASE WHEN products.price_set THEN products.compare_fils ELSE EXCLUDED.compare_fils END,
         available = EXCLUDED.available`,[JSON.stringify(b.slice(c,c+2e3))])}async function i(){let a="memory"===process.env.EMBEDDED_DB,d=a?void 0:process.env.DATABASE_URL;if(!d&&!a)throw Error("DATABASE_URL is required in production");let i=d?await f(d):await e(a?void 0:b.default.join(process.cwd(),".pglite"));try{await g(i);let[{n:a}]=await i.query("SELECT count(*)::int AS n FROM products");return a||await h(i,function(){let a=new Map;for(let b=0;b<128;b++)for(let[d,e]of Object.entries((0,c.f)(`products/${String(b).padStart(3,"0")}.json`)))a.set(d,e.sku??"");let b=a=>null==a?null:Math.round(100*a);return(0,c.f)("cards.json").map(c=>({handle:c.h,title:c.t,sku:a.get(c.h)??"",image:c.i,price_fils:b(c.p),compare_fils:b(c.c),available:c.a}))}()),i}catch(a){throw await i.close().catch(()=>{}),a}}let j=globalThis;a.s(["f",0,function(){return j.svDb??=i().catch(a=>{throw j.svDb=void 0,a}),j.svDb}],11375)}];

//# sourceMappingURL=src_server_db_ts_057z-0qkr3dzi._.js.map