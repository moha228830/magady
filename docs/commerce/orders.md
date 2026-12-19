# Orders: decisions and rules

## Confirmed by the owner (2026-12-18)
- Independent store, not Shopify. Back end inside Next.js with PostgreSQL.
- The site tracks stock. Launch market: UAE only. Payment: cash on delivery.

## Rules (checked in `tests/orders.test.ts`)
1. Prices come from the database. If the customer saw another subtotal, the order is refused and the cart refreshes.
2. An order reserves stock for all its lines or is refused as a whole. Parallel orders cannot oversell.
3. One checkout makes one order, however often it is sent.
4. Saved orders keep the title, SKU and price of the day.
5. Re-importing the catalog never changes stock, reservations or past orders.
6. Assumption: at most 5 unconfirmed orders per phone per hour.

## Dashboard rules (`/admin`, checked in `tests/admin.test.ts`)
1. Steps: pending → confirmed → shipped → delivered, or returned after shipping. Cancel only before shipping.
2. Confirming needs a shipping fee (0 = free). Cancelling releases the reservation. Shipping takes the units off the
   shelf count. A return adds them back only if the merchant ticks it.
3. Cash is recorded separately from delivery.
4. A shelf count cannot be lower than what open orders reserve. Counted products override the catalog's available flag.
5. A step sent from an outdated page is refused.
6. The owner signs in with ADMIN_EMAIL and ADMIN_PASSWORD_HASH (`npm run admin:password`); staff have their own accounts. Sessions last 12 hours; 5 tries
   with a wrong password lock that address for 5 minutes. Every page, action and export checks the session itself.

## Prices, reviews, alerts (checked in `tests/store.test.ts`)
1. A price set in the dashboard is what customers see and pay, and a catalog import leaves it alone.
2. Only a delivered product can be reviewed, once, from the order's page. The merchant publishes it. First name only.
3. A new order rings while the dashboard is open and notifies every registered device. The message has no customer data.

## Discounts, rescuers, catalog (checked in `tests/dashboard.test.ts`)
1. The server works out a discount. If it differs from what the customer saw, the order is refused. Delivery is never discounted.
2. A percentage does not add to a sale price unless the code says so: the better of the two applies.
3. An order uses a code once; cancelling gives the use back. Parallel orders cannot share the last use.
4. A rescuer's code is 10%, permanent, and works only with the approved phone number. Withdrawing approval stops it.
5. A hidden product leaves the store and cannot be ordered. Every change of a count is logged with its reason.
6. Sales in reports: products after discount, without delivery, cancelled or returned orders, on the UAE day of the order.

## Products, collections, staff, phone orders (checked in `tests/content.test.ts`)
1. Once a product is edited here, a catalog import leaves its name, SKU and picture alone.
2. Only products and collections created here can be deleted, and a product not while an open order holds it.
3. The "discounts" collection fills itself. The store's main menu is fixed; new collections show above "all products".
4. An order taken by phone follows the checkout's rules at today's prices, also when sent twice.
5. Delivery details can change until the order ships. To change its products: cancel it and copy it as a new order.
6. Only the owner manages staff. New-order alerts go only to accounts that may see orders.

## Open
- Stock counts are unknown (the public catalog has no quantities). `stock = NULL` means "not counted": only the
  available flag decides. Owner must supply counts.
- Shipping fee: not decided. Until it is set in `/admin/settings`, orders save NULL, "set on confirmation".
- Push alerts are signed and encrypted in tests; delivery to a real phone is not tested yet (needs HTTPS).
- Policies: card, export and account paragraphs were removed and the privacy policy rewritten. The owner must approve them.
- Rules for prescription medicines: not verified.

## Running
Development uses an embedded PostgreSQL in `.pglite/` (one process at a time). Production needs `DATABASE_URL`
and sets up an empty database itself; see `deploy.md`. `TEST_DATABASE_URL` runs the tests on a real, empty server.
