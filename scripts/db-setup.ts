/** Creates/updates the tables and refreshes products from ./data. Usage: DATABASE_URL=… npm run db:setup */
import { importProducts, migrate, openPostgres, readCatalogProducts } from "../src/server/db.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL first (development without it sets itself up).");
const db = await openPostgres(url);
try {
  await migrate(db);
  const rows = readCatalogProducts();
  await importProducts(db, rows);
  console.log(`ready: ${rows.length} products`);
} finally {
  await db.close();
}
