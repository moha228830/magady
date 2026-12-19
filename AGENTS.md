<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# vetShop

Arabic (right to left) and English veterinary store for the UAE: Next.js App Router, React, TypeScript strict, CSS Modules, PostgreSQL.
Read `docs/architecture.md` first: layers, brand and themes, dashboard, security.

- `npm run dev`, `npm test`, `npm run check` (lint, types, build)
- No `any`, named exports, 2-space indentation, mobile first, no inline styles unless the value is dynamic
- Colors only from `src/app/themes.css`; contacts only from the database
