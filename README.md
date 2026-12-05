# Supplier Catalogue Sync

Imports a supplier catalogue, places orders with a mock supplier, and receives order status updates by webhook. One React page shows products and orders.

Node.js, Express, MongoDB, React. Part A is in [docs/part-a.md](docs/part-a.md).

## Run

Needs Node 22 and Docker.

```bash
docker compose up -d

cd server
cp .env.example .env
npm install
npm run import
npm run dev
```

In another terminal:

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173.

## Test

```bash
cd server
npm test
```

## API

| Method | URL                      |
|--------|--------------------------|
| GET    | `/api/products?search=`  |
| GET    | `/api/orders`            |
| POST   | `/api/orders`            |
| POST   | `/api/webhooks/supplier` |

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: order-001" \
  -d '{"sku": "BLS-1001", "qty": 2}'
```

## Decisions

- **Import:** matches on SKU (uppercased), so running it twice changes nothing. Bad rows are skipped with a reason. If a SKU appears twice, the first row wins.
- **Orders:** the order is saved before calling the supplier. Up to 3 attempts, then it is marked `failed`. A unique index on the `Idempotency-Key` stops duplicates, even for requests sent at the same moment.
- **Webhook:** the signature is checked on the raw body. Repeated `event_id`s are ignored. The secret is in `.env`, not in code.
- **Database:** Mongo in Docker, so the import script and the API share one database.

## Update: supplier catalogue file

The supplier sent `supplier_catalogue.xlsx` after I submitted, because it was missing from the brief. The email named a CSV, but the attachment is an Excel file, so the import now reads that file as-is. I had typed my first version of the CSV from Appendix B.

Only the import task (B1) changed:

- `npm run import` reads `data/supplier_catalogue.xlsx` with `read-excel-file`. It replaces `csv-parse`, and I deleted the CSV I typed.
- In Excel, prices and stock are numbers and empty cells have no value. The row parser now turns every cell into text first. It uses `?? ''`, not `|| ''`, so a stock of `0` (BLS-1003) is kept and not reported as "missing stock".
- The result is the same as before: 9 products imported and 5 rows skipped (POA price, duplicate BLS-1002, missing SKU, negative stock, missing stock). Running it again still changes nothing.

## With more time

- Ignore webhook events older than the order's last update.
- Save the webhook event and order change in one transaction.
- Retry failed orders in the background instead of while the customer waits.
- More tests: import rules, idempotency, retries.

## AI tools

I used Claude Code to plan from the brief, write the code, test it, and draft Part A and this README. I reviewed each step and made the decisions above.
