/* eslint-disable @typescript-eslint/no-require-imports -- the sandbox runs this file as it is, as CommonJS */
// Runs the built store inside a Tapnova sandbox: mounted under /api, and within its content policy, which allows
// scripts, styles and pictures from the page's own address only.
const http = require("node:http");
const { isBuiltin, registerHooks } = require("node:module");
const { pathToFileURL } = require("node:url");
const { createHash } = require("node:crypto");
const { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { Readable } = require("node:stream");
const path = require("node:path");

const { DATA_URL, SHARDS, EXTERNALS } = require("./sandbox.json");
const BASE = "/api";

/* ---------------- the build, with its real file names
   The host drops names with brackets and binary files, so build.mjs stores them escaped and as base64,
   and the smallest files together in one. The data folder is
   the one place the app may write. */
const HOME = path.join(process.env.DATA_DIR, "app");
const STORED = path.join(__dirname, "store");
rmSync(HOME, { recursive: true, force: true });
const restore = (name, content) => {
  const file = path.join(HOME, "store", name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
};
for (const f of readdirSync(STORED, { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue;
  const from = path.join(f.parentPath, f.name);
  const name = path.relative(STORED, from).replace(/_x([0-9A-F]{2})_/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  restore(name, readFileSync(from));
}
for (const [name, text] of Object.entries(require("./binary.json"))) restore(name, Buffer.from(text, "base64"));
for (const [name, text] of Object.entries(require("./small.json"))) restore(name, text);

process.env.NODE_ENV = "production";
process.env.EMBEDDED_DB = "memory";
process.env.__NEXT_PRIVATE_STANDALONE_CONFIG = JSON.stringify(
  JSON.parse(readFileSync(path.join(STORED, "required-server-files.json"), "utf8")).config,
);
// packages are looked up from here, and the build names its external ones "<package>-<hash>"
const HERE = pathToFileURL(__filename).href;
const BUILT = pathToFileURL(HOME).href;
registerHooks({
  resolve(name, context, next) {
    const target = Object.hasOwn(EXTERNALS, name) ? EXTERNALS[name] : name;
    const bare = !/^(\.|\/|[a-z]+:|[A-Z]:)/.test(name) && !isBuiltin(name);
    if (!bare || !context.parentURL?.startsWith(BUILT)) return next(target, context);
    // require() ignores another parentURL, import() follows it
    return context.conditions.includes("import") ? next(target, { ...context, parentURL: HERE }) : next(require.resolve(target), context);
  },
});

/* ---------------- catalog: too big for the project, so it is read from the public repository at start */
async function loadCatalog() {
  const names = ["cards.json", "collections.json", "search.json", "content.json"];
  names.push("en/collections.json", "en/content.json");
  for (let n = 0; n < SHARDS; n++) {
    const shard = `products/${String(n).padStart(3, "0")}.json`;
    names.push(shard, `en/${shard}`);
  }
  const data = new Map();
  const take = async () => {
    for (let name = names.pop(); name; name = names.pop()) {
      const res = await fetch(DATA_URL + name, { signal: AbortSignal.timeout(60_000) });
      if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
      data.set(
        name,
        (await res.text()).replaceAll("https://cdn.shopify.com/", `${BASE}/_img/`).replaceAll('href=\\"/', `href=\\"${BASE}/`),
      );
    }
  };
  await Promise.all(Array.from({ length: 8 }, take));
  globalThis.svData = data;
}

/* ---------------- pictures: the store's picture host only, never another address */
async function picture(req, res) {
  const url = new URL(req.url.slice(`${BASE}/_img`.length), "https://cdn.shopify.com");
  if (url.origin !== "https://cdn.shopify.com" || !url.pathname.startsWith("/s/files/")) return res.writeHead(404).end();
  const up = await fetch(url, { headers: { accept: req.headers.accept ?? "image/*" }, signal: AbortSignal.timeout(20_000) });
  const type = up.headers.get("content-type") ?? "";
  if (!up.ok || !/^image\/(jpeg|png|webp|gif|avif)/.test(type)) return res.writeHead(404).end();
  res.writeHead(200, { "content-type": type, "cache-control": "public, max-age=31536000, immutable" });
  Readable.fromWeb(up.body).on("error", () => res.destroy()).pipe(res);
}

/* ---------------- inline scripts and style attributes become files of this address */
const files = new Map();
const keep = (text) => {
  const id = createHash("sha256").update(text).digest("hex");
  files.delete(id);
  files.set(id, text);
  if (files.size > 5000) files.delete(files.keys().next().value);
  return `${BASE}/_s/${id}.js`;
};
const APPLY_STYLES =
  'document.querySelectorAll("[data-style]").forEach(function(e){e.style.cssText=e.getAttribute("data-style");e.removeAttribute("data-style")})';
function externalize(html) {
  const parts = html.split(/(<script\b[^>]*>[\s\S]*?<\/script>)/);
  const out = parts.map((part, i) => {
    if (i % 2 === 0) return part.replace(/(<[a-z][^<>]*?) style="/gi, '$1 data-style="');
    const [, attrs, code] = part.match(/^<script\b([^>]*)>([\s\S]*)<\/script>$/);
    if (!code || /\ssrc=|type="application\//.test(attrs)) return part;
    return `<script${attrs} src="${keep(code)}"></script>`;
  });
  return out.join("").replace("</body>", `<script src="${keep(APPLY_STYLES)}"></script></body>`);
}

/** Holds back HTML answers until they are whole, then rewrites them. Everything else passes as it is. */
function rewriteHtml(res) {
  const { writeHead, write, end, flushHeaders } = res;
  const chunks = [];
  let html;
  const isHtml = () => (html ??= String(res.getHeader("content-type") ?? "").startsWith("text/html"));
  res.writeHead = function (status, ...rest) {
    const headers = rest.find((x) => x && typeof x === "object");
    if (headers) for (const [k, v] of Object.entries(headers)) this.setHeader(k, v);
    res.statusCode = status;
    return isHtml() ? this : writeHead.call(this, status);
  };
  res.flushHeaders = function () {
    if (!isHtml()) flushHeaders.call(this);
  };
  res.write = function (chunk, enc, cb) {
    if (!isHtml()) return write.call(this, chunk, enc, cb);
    chunks.push(Buffer.from(chunk, typeof enc === "string" ? enc : undefined));
    (typeof enc === "function" ? enc : cb)?.();
    return true;
  };
  res.end = function (chunk, enc, cb) {
    if (!isHtml()) return end.call(this, chunk, enc, cb);
    if (chunk && typeof chunk !== "function") chunks.push(Buffer.from(chunk, typeof enc === "string" ? enc : undefined));
    const body = Buffer.from(externalize(Buffer.concat(chunks).toString("utf8")));
    res.removeHeader("etag");
    res.setHeader("content-length", body.length);
    writeHead.call(res, res.statusCode);
    return end.call(res, res.req.method === "HEAD" ? undefined : body);
  };
}

const ready = (async () => {
  const started = Date.now();
  await loadCatalog();
  const app = require("next")({ dev: false, dir: HOME });
  await app.prepare();
  console.log(`store ready in ${Date.now() - started} ms`);
  return app.getRequestHandler();
})();
ready.catch((e) => {
  console.error("store did not start:", e);
  process.exit(1);
});

http
  .createServer(async (req, res) => {
    try {
      if (req.url === "/healthz") return res.end("ok");
      const script = req.url.match(/^\/api\/_s\/([0-9a-f]{64})\.js$/);
      if (script) {
        const text = files.get(script[1]);
        if (text === undefined) return res.writeHead(404).end();
        res.writeHead(200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "private, max-age=300" });
        return res.end(text);
      }
      if (req.url.startsWith(`${BASE}/_img/`)) return await picture(req, res);
      // the host sends only /api/... here: a bare /api gets web/index.html, which leads to /api/, the home page
      if (/^\/api\/(\?|$)/.test(req.url)) req.url = BASE + req.url.slice(BASE.length + 1);
      const handle = await ready;
      res.setHeader("x-robots-tag", "noindex");
      rewriteHtml(res);
      await handle(req, res);
    } catch (e) {
      console.error("request failed:", e instanceof Error ? e.message : "unknown");
      if (!res.headersSent) res.writeHead(502);
      res.destroy();
    }
  })
  .listen(process.env.PORT ?? 3001);
