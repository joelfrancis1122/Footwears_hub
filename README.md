# FOOTSTOCK · Footwear Inventory Management

A Next.js (App Router) footwear inventory management application backed by serverless API routes and MongoDB (Mongoose).

## Features
- **Dashboard**: Total pairs in stock, models count, low-stock and out-of-stock alerts, quick actions, and dark/light theme toggle.
- **Inventory**: Search and filter by department, category, brand, colour, size, and stock status; quick `+1` / `−1` / minimum preset adjustments; per-colour MRP and compressed image uploads with full-screen photo preview.
- **Restock / Purchase Planner**: Lists low-stock and out-of-stock variants with calculated purchase quantities and CSV export.
- **Categories & Brands**: Department-scoped category management (with archiving) and brand management (with cascading renames).
- **Stock History**: Full transaction log of stock receipts, sales, manual adjustments, and removals with CSV export.

## Tech Stack
- Next.js 15 (App Router) + React 19 + TypeScript
- Next.js Serverless API Route Handlers (`src/app/api/...`)
- MongoDB with Mongoose (`src/models/Footstock.ts`)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local` (see `.env.example`):
   ```env
   MONGO_URI=your_mongodb_connection_string
   PORT=5000
   ```

3. Run the development server (runs on port `5000`):
   ```bash
   npm run dev
   ```

4. Build and start for production:
   ```bash
   npm run build
   npm start
   ```

## Serverless API Routes
- `GET /api/health` — Verify MongoDB connectivity
- `GET /api/inventory` — Fetch categories, brands, models, and stock history
- `GET, POST /api/models` — List or create footwear models
- `PATCH, DELETE /api/models/[id]` — Update model details, colours, photos, MRP, sizes, presets, or remove model
- `POST /api/stock/adjust` — Atomic stock in/out/set adjustments with history logging
- `GET, POST, PATCH, DELETE /api/categories` — Manage department categories
- `GET, POST, PATCH, DELETE /api/brands` — Manage brands
- `GET /api/history` — Fetch stock transaction history
- `POST /api/import` — Import local browser `footstock_v1` data into MongoDB
