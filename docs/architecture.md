# Architecture

Four layers. An import may only point inwards; ESLint (`eslint.config.mjs`) refuses the rest.

| Layer | Folder | Holds | May import |
|---|---|---|---|
| Domain | `src/domain` | Rules without a framework or database: money, phone and order checks, statuses, discounts, periods | nothing |
| Server, lib | `src/server`, `src/lib` | `server`: everything that reads or writes the database. `lib`: the exported catalog and small helpers | domain |
| Components | `src/components` | Store interface | domain, lib |
| App | `src/app` | Routes: read the request, call one server function, render | all |

- A server function takes `db` as its first argument, so tests run the same code on an in-memory PostgreSQL.
- Every dashboard page and action begins with `requireAdmin("<area>")`; exports name their area to `csvDownload`. Roles and
  areas are in `src/domain/staff.ts`. Layouts, the menu and `src/proxy.ts` do not protect anything by themselves.
- Store pages read products and collections from `src/server/live-catalog.ts` only: the export in `data/` with the
  merchant's changes laid over it. After such a change call `refreshStore()`.
- Text written in the dashboard is plain text. `src/domain/rich-text.ts` is the only place that turns it into HTML.
- Dashboard features live in `src/app/admin/(panel)/<feature>/`: `page.tsx`, `actions.ts`, their own small components.

## Languages
- Arabic at the plain address, English under `/en`. `src/proxy.ts` rewrites plain addresses to `app/[lang]`; the dashboard
  is Arabic only.
- A sentence is written in Arabic inside `t("...")` (`getT()` in Server Components, `useT()` in client ones); its English
  is in `src/i18n/en.json`. Values are `{name}`. A test fails for a sentence without English.
- Links come from `@/i18n/client` (`Link`, `useRouter`), never `next/link`, so the visitor stays in their language.
- English product texts, collections, articles and policies are in `data/en`, menus in `content.en.json`; both are written
  by `scripts/build_en_data.py` beside the catalog export. Text the merchant writes in the dashboard is shown as written.
- To add a language: add it to `src/domain/locale.ts`, a dictionary, its data folder and font, and the proxy matcher stays.

## Brand and themes
- `src/app/themes.css` holds every color of the store and the dashboard, one block per theme. Other styles name a role
  (`--brand`, `--accent`, `--ink`, ...), never a color. The merchant picks the theme in `/admin/brand`; the root layout
  writes it on `<html data-theme>`.
- To add a theme: copy a block in `themes.css`, change its values, add its line to `src/domain/themes.ts`. A test checks
  that no value is missing and that text on every colored surface is readable.
- The name is in `src/domain/brand.ts`, the drawn logo in `src/components/Logo.tsx`. Fonts: Tajawal, and Manrope for
  Latin letters and digits.
- Phone, WhatsApp, email, social and app links come from the database (`settings.contacts`, checked by
  `src/domain/contacts.ts`). An empty one hides its button; never write a contact in a page.

## Dashboard design system (`src/app/admin/_ui`)
- `theme.module.css`: the dashboard's own sizes (spacing, radius, type). Colors come from the store's theme.
- `kit.tsx`: page header, card, tabs, table, badges, tiles, bars, pager. `form.tsx`: `ActionForm` and fields.
  `ImagePicker.tsx`, `PickList.tsx`: pictures and long tick lists, sent as repeated hidden fields.
- `TrendChart.tsx`: one series with crosshair, keyboard and table view. `Shell.tsx`: side menu, drawer on phones.
- Tables turn into cards below 900px. Right to left throughout; time runs right to left too.

## Security
- Prices, discounts, stock and statuses are decided in the database transaction, never taken from the browser.
- Staff accounts are created by the owner with a first password, which must be replaced at the first sign-in. Role and
  state are read on every request. A password changed in the dashboard gives way when ADMIN_PASSWORD_HASH is set anew.
- Pictures: the type comes from the file's first bytes (JPEG, PNG, WebP), up to 3 MB, stored in the database, served
  with `nosniff`. Forms accept only addresses of stored pictures or ones the item already had.
- Passwords: scrypt. Sessions: random token, stored hashed, 12 hours, `HttpOnly` and `SameSite=Lax`, path `/admin`.
- Limits per visitor (`rate-limit.ts`): login 5 per 5 minutes, orders 40 and rescuer applications 5 per hour, discount
  codes 20 per 10 minutes. They trust the last `X-Forwarded-For` entry, so the app must stay behind the Caddy proxy.
- Content policy: the dashboard runs only scripts with the request's nonce (`src/proxy.ts`). Store pages are prepared
  at build time, so theirs allows inline scripts (`next.config.ts`); descriptions are checked for scripts by a test.
- Exports neutralise spreadsheet formulas. The activity log holds no passwords or customer details.
