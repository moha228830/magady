# Publishing the store

Needs: a Linux server with Docker, and a domain whose DNS points to it. Ports 80 and 443 open.

1. `npm run admin:password` on your computer, then copy `.env.example` to `.env` on the server and fill it in.
2. `docker compose up -d --build`. The first start creates the tables and loads the catalog.
3. Open `https://<domain>/admin`: set the shipping fee and the counts, then turn on alerts from each phone.

- Update: copy the new version, then `docker compose up -d --build`. New tables are added by themselves.
- Refresh the catalog of a live store: `npm run db:setup` with its `DATABASE_URL`. Prices set in the dashboard,
  counts, orders and reviews stay.
- Backup, daily and kept on another machine:
  `docker compose exec -T db pg_dump -U shopivet -Fc shopivet > shopivet.dump`
- Restore: `docker compose exec -T db pg_restore -U shopivet -d shopivet --clean --if-exists < shopivet.dump`
