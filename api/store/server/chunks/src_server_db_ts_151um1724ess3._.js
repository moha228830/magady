module.exports=[82197,55577,e=>{"use strict";var t=e.i(50227),i=e.i(2157);function r(e){let r=globalThis.svData;return JSON.parse(r?.get(e)??(0,i.readFileSync)(t.default.join(process.cwd(),"data",e),"utf8"))}e.s(["f",0,r],55577);let a=[{id:"001_orders",sql:`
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
ALTER TABLE settings ADD COLUMN vapid_public text, ADD COLUMN vapid_private text;`}];async function s(t){let{PGlite:i}=await e.A(19988),r=t?await i.create(t):await i.create();return{query:async(e,t)=>(await r.query(e,t)).rows,exec:e=>r.exec(e),tx:e=>r.transaction(t=>e({query:async(e,i)=>(await t.query(e,i)).rows})),close:()=>r.close()}}async function E(t){let{Pool:i}=await e.A(19208),r=new i({connectionString:t,max:10});return r.on("error",e=>console.error("postgres pool:",e.message)),{query:async(e,t)=>(await r.query(e,t)).rows,exec:e=>r.query(e),async tx(e){let t,i=await r.connect();try{await i.query("BEGIN");let t=await e({query:async(e,t)=>(await i.query(e,t)).rows});return await i.query("COMMIT"),t}catch(e){throw await i.query("ROLLBACK").catch(e=>t=e),e}finally{i.release(t)}},close:()=>r.end()}}async function n(e){await e.exec("CREATE TABLE IF NOT EXISTS migrations (id text PRIMARY KEY, at timestamptz NOT NULL DEFAULT now())");let t=new Set((await e.query("SELECT id FROM migrations")).map(e=>e.id));for(let i of a)t.has(i.id)||await e.exec(`BEGIN;SELECT pg_advisory_xact_lock(7261);${i.sql};INSERT INTO migrations (id) VALUES ('${i.id}');COMMIT;`)}async function o(e,t){for(let i=0;i<t.length;i+=2e3)await e.query(`INSERT INTO products (handle, title, sku, image, price_fils, compare_fils, available)
       SELECT * FROM jsonb_to_recordset($1::jsonb)
         AS r(handle text, title text, sku text, image text, price_fils int, compare_fils int, available boolean)
       ON CONFLICT (handle) DO UPDATE SET title = EXCLUDED.title, sku = EXCLUDED.sku, image = EXCLUDED.image,
         price_fils = CASE WHEN products.price_set THEN products.price_fils ELSE EXCLUDED.price_fils END,
         compare_fils = CASE WHEN products.price_set THEN products.compare_fils ELSE EXCLUDED.compare_fils END,
         available = EXCLUDED.available`,[JSON.stringify(t.slice(i,i+2e3))])}async function L(){let e="memory"===process.env.EMBEDDED_DB,i=e?void 0:process.env.DATABASE_URL;if(!i&&!e)throw Error("DATABASE_URL is required in production");let a=i?await E(i):await s(e?void 0:t.default.join(process.cwd(),".pglite"));try{await n(a);let[{n:e}]=await a.query("SELECT count(*)::int AS n FROM products");return e||await o(a,function(){let e=new Map;for(let t=0;t<128;t++)for(let[i,a]of Object.entries(r(`products/${String(t).padStart(3,"0")}.json`)))e.set(i,a.sku??"");let t=e=>null==e?null:Math.round(100*e);return r("cards.json").map(i=>({handle:i.h,title:i.t,sku:e.get(i.h)??"",image:i.i,price_fils:t(i.p),compare_fils:t(i.c),available:i.a}))}()),a}catch(e){throw await a.close().catch(()=>{}),e}}let N=globalThis;e.s(["f",0,function(){return N.svDb??=L().catch(e=>{throw N.svDb=void 0,e}),N.svDb}],82197)}];

//# sourceMappingURL=src_server_db_ts_151um1724ess3._.js.map