# Inventory Backend (Node.js + WebSocket)

## Setup

1. Copy `.env.example` to `.env` and fill the values.
2. Ensure PostgreSQL schema is applied:
   - `inventory_schema.sql`
   - `inventory_schema_upgrade_postgres.sql`
3. Install dependencies:
   - `npm install`
4. Run in development mode:
   - `npm run dev`

## Endpoints

- `GET /api/health`
- `GET /api/ledger`

### Ledger filters

Use query params:
- `product_id`
- `location_id`
- `movement_type`
- `from`
- `to`
- `limit`
- `offset`

## WebSocket

- URL: `ws://localhost:4000/ws`
- Incoming stock updates are broadcast as:
  - event: `stock.changed`
  - payload: row from PostgreSQL NOTIFY payload

## Notes

- The server listens to PostgreSQL `stock_events` channel.
- `stock_events` is emitted by trigger in `inventory_schema_upgrade_postgres.sql`.
