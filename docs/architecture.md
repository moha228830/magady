# Architecture

Four layers. An import may only point inwards; ESLint (`eslint.config.mjs`) refuses the rest.

| Layer | Folder | Holds | May import |
|---|---|---|---|
| Domain | `src/domain` | Rules without a framework or database: money, phone and order checks, statuses, discounts, periods | nothing |
| Server, lib | `src/server`, `src/lib` | `server`: everything that reads or writes the database. `lib`: the exported catalog and small helpers | domain |
| Components | `src/components` | Store interface | domain, lib |
| App | `src/app` | Routes: read the request, call one server function, render | all |

- A server function takes `db` as its first argument, so tests run the same code on an in-memory PostgreSQL.
- Every dashboard page, action and export begins with `requireAdmin()` (or `isAdmin()` in `csvDownload`). Layouts and
  `src/proxy.ts` do not protect anything by themselves.
- Dashboard features live in `src/app/admin/(panel)/<feature>/`: `page.tsx`, `actions.ts`, their own small components.

## Dashboard design system (`src/app/admin/_ui`)
- `theme.module.css`: the tokens (colors, spacing, radius, type). Other files use the names, never a raw value.
- `kit.tsx`: page header, card, tabs, table, badges, tiles, bars, pager. `form.tsx`: `ActionForm` and fields.
- `TrendChart.tsx`: one series with crosshair, keyboard and table view. `Shell.tsx`: side menu, drawer on phones.
- Tables turn into cards below 900px. Right to left throughout; time runs right to left too.

## Security
- Prices, discounts, stock and statuses are decided in the database transaction, never taken from the browser.
- Passwords: scrypt. Sessions: random token, stored hashed, 12 hours, `HttpOnly` and `SameSite=Lax`, path `/admin`.
- Limits per visitor (`rate-limit.ts`): login 5 per 5 minutes, orders 40 and rescuer applications 5 per hour, discount
  codes 20 per 10 minutes. They trust the last `X-Forwarded-For` entry, so the app must stay behind the Caddy proxy.
- Content policy: the dashboard runs only scripts with the request's nonce (`src/proxy.ts`). Store pages are prepared
  at build time, so theirs allows inline scripts (`next.config.ts`); descriptions are checked for scripts by a test.
- Exports neutralise spreadsheet formulas. The activity log holds no passwords or customer details.
