/**
 * Puts together the project a Tapnova sandbox runs. Usage: node scripts/tapnova/build.mjs <empty folder>
 * Reads the catalog from the public repository at the current commit, so push that commit first.
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, globSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const out = path.resolve(process.argv[2] ?? "");
if (!process.argv[2] || (existsSync(out) && readdirSync(out).length)) throw new Error("Give an empty folder.");
const api = path.join(out, "api");
const json = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
const run = (cmd, opts = {}) => execFileSync(cmd, { stdio: "inherit", shell: true, ...opts });

rmSync("store", { recursive: true, force: true });
run("npx next build", { env: { ...process.env, TAPNOVA: "1", NEXT_PUBLIC_BASE_PATH: "/api" } });

mkdirSync(api, { recursive: true });
// The host takes plain file names and text only: other characters are escaped, binary files travel as base64.
// It also holds 500 files at most, so the many tiny server files travel together. server.js puts all of them back at start.
const skip = /(\.map|\.nft\.json)$|^((build|cache|node_modules|diagnostics|types|standalone)\/|(trace|trace-build|turbopack|lock)$)/;
const SMALL_BYTES = 2000;
const binary = {};
const small = {};
for (const f of globSync("store/**/*", { withFileTypes: true })) {
  if (!f.isFile()) continue;
  const from = path.join(f.parentPath, f.name);
  const name = path.relative("store", from).replaceAll("\\", "/");
  if (skip.test(name)) continue;
  if (/\.(woff2|ico|ico\.body)$/.test(name)) {
    binary[name] = readFileSync(from, "base64");
    continue;
  }
  if (name.startsWith("server/") && statSync(from).size < SMALL_BYTES) {
    small[name] = readFileSync(from, "utf8");
    continue;
  }
  if (/_x[0-9A-F]{2}_/.test(name)) throw new Error(`cannot escape ${name}`);
  const to = path.join(api, "store", name.replace(/[^\w./-]/g, (c) => `_x${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}_`));
  mkdirSync(path.dirname(to), { recursive: true });
  cpSync(from, to);
}
json(path.join(api, "binary.json"), binary);
json(path.join(api, "small.json"), small);

// the build writes this computer's folder into its settings
const here = JSON.stringify(process.cwd()).slice(1, -1);
for (const f of ["images-manifest.json", "required-server-files.js", "required-server-files.json"]) {
  const file = path.join(api, "store", f);
  if (existsSync(file)) writeFileSync(file, readFileSync(file, "utf8").replaceAll(here, "."));
}

const externals = {};
for (const f of globSync("store/server/**/*.js"))
  for (const [name, pkg] of readFileSync(f, "utf8").matchAll(/(?<=["'])(@electric-sql\/pglite|pg)-[0-9a-f]{16}(?=["'])/g)) externals[name] = pkg;
const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
json(path.join(api, "sandbox.json"), {
  DATA_URL: `https://raw.githubusercontent.com/moha228830/magady/${commit}/data/`,
  SHARDS: readdirSync("data/products").length,
  EXTERNALS: externals,
});
cpSync("scripts/tapnova/server.js", path.join(api, "server.js"));

const { dependencies: d } = JSON.parse(readFileSync("package.json", "utf8"));
const version = (p) => JSON.parse(readFileSync(`node_modules/${p}/package.json`, "utf8")).version;
json(path.join(api, "package.json"), {
  name: "magady-sandbox",
  version: "1.0.0",
  private: true,
  dependencies: Object.fromEntries(["@electric-sql/pglite", "next", "pg", "react", "react-dom"].filter((p) => d[p]).map((p) => [p, version(p)])),
});
run("npm install --package-lock-only --ignore-scripts --no-audit --no-fund", { cwd: api });

// the old home page's product pictures are not used any more; the rest are served from the root of the address; every other path goes to the store
cpSync("public/sites", path.join(out, "web", "sites"), { recursive: true, filter: (f) => !/\.gitkeep$|[\\/]shopivet[\\/]products$/.test(f) });
cpSync("scripts/tapnova/go.js", path.join(out, "web", "go.js"));
writeFileSync(
  path.join(out, "web", "index.html"),
  '<!doctype html>\n<html lang="ar" dir="rtl">\n<head><meta charset="utf-8"><title>شوبيفيت</title><script src="/go.js"></script><noscript><meta http-equiv="refresh" content="0;url=/api/"></noscript></head>\n<body><a href="/api/">افتح المتجر</a></body>\n</html>\n',
);
json(path.join(out, "tapnova.server.json"), {
  version: 1,
  project: "magady",
  api: { entry: "server.js", health: "/healthz", env: ["ADMIN_EMAIL", "ADMIN_PASSWORD_HASH"] },
  web: { dir: "web" },
});
// Tapnova takes a repository only when it holds a phone app; this one just says where the store is
mkdirSync(path.join(out, "lib"));
writeFileSync(
  path.join(out, "pubspec.yaml"),
  'name: magady\nenvironment:\n  sdk: ">=3.0.0 <4.0.0"\ndependencies:\n  flutter:\n    sdk: flutter\nflutter:\n  uses-material-design: true\n',
);
writeFileSync(
  path.join(out, "lib", "main.dart"),
  `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(
      home: Directionality(
        textDirection: TextDirection.rtl,
        child: Scaffold(body: Center(child: Text('المتجر يعمل كموقع: افتح رابط الموقع'))),
      ),
    ));
`,
);
const all = globSync("**/*", { cwd: out, withFileTypes: true }).filter((f) => f.isFile());
if (all.length > 500) throw new Error(`${all.length} files; a project holds 500`);
console.log(`${all.length} files in ${out}; external packages: ${Object.keys(externals).join(", ")}`);
