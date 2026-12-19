# magady

Arabic (RTL) veterinary store for the UAE: catalog of 25,000+ products, cart, cash-on-delivery checkout, and a
dashboard for orders, stock, prices, reviews and new-order alerts.

Next.js 16, React 19, TypeScript, PostgreSQL.

## Run it

```bash
npm install
npm run admin:password   # the dashboard login, saved in .env.local
npm run dev              # http://localhost:3000, dashboard at /admin
```

Development needs no database server: an embedded one is created in `.pglite/`.

- `npm test`: business rules (orders, stock, prices, reviews, login)
- `npm run check`: lint, types and production build
- [Publishing](docs/commerce/deploy.md)
- [Rules and open decisions](docs/commerce/orders.md)

Started from [ai-website-cloner-template](https://github.com/JCodesMore/ai-website-cloner-template) (MIT, see `LICENSE`).
