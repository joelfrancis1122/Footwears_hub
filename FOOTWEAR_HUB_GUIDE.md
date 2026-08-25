# 👟 FootWear Hub — Complete Architectural, Operational & Real-World Guide

Welcome to the official manual for **FootWear Hub (Shop Management & POS System)**. This guide provides an in-depth breakdown of every feature, a **"When to Use Which Option" Cheat Sheet**, and **Real-World Shop Scenarios** explaining step-by-step how the software powers daily footwear retail operations.

---

## 📑 Table of Contents
1. [System Architecture Overview](#system-architecture-overview)
2. [Quick Reference: When to Use Which Option](#quick-reference-when-to-use-which-option)
3. [The 11 Core Sections Explained](#the-11-core-sections-explained)
   - [1. Dashboard (`/`)](#1-dashboard-)
   - [2. Products & Inventory (`/products`)](#2-products--inventory-products)
   - [3. POS Billing Terminal (`/sales`)](#3-pos-billing-terminal-sales)
   - [4. Sales Analytics (`/analytics`)](#4-sales-analytics-analytics)
   - [5. Returns & Exchanges (`/returns`)](#5-returns--exchanges-returns)
   - [6. Customer Registry (`/customers`)](#6-customer-registry-customers)
   - [7. Suppliers & Procurement (`/suppliers`)](#7-suppliers--procurement-suppliers)
   - [8. Finance & Expenses (`/finance`)](#8-finance--expenses-finance)
   - [9. Discounts & Promotions (`/discounts`)](#9-discounts--promotions-discounts)
   - [10. Staff Management (`/staff`)](#10-staff-management-staff)
   - [11. Store Settings & Backup (`/settings`)](#11-store-settings--backup-settings)
4. [🏪 Real-World Retail Scenarios & Step-by-Step Flows](#-real-world-retail-scenarios--step-by-step-flows)
   - [Scenario 1: Receiving New Stock from a Supplier](#scenario-1-receiving-new-stock-from-a-supplier)
   - [Scenario 2: Customer Walk-in Purchase & Billing at Counter](#scenario-2-customer-walk-in-purchase--billing-at-counter)
   - [Scenario 3: Quick 1-Click Size Restocking & Inventory Adjustments](#scenario-3-quick-1-click-size-restocking--inventory-adjustments)
   - [Scenario 4: Customer Return & Size Exchange](#scenario-4-customer-return--size-exchange)
   - [Scenario 5: Launching a Weekend Discount Campaign](#scenario-5-launching-a-weekend-discount-campaign)
   - [Scenario 6: Recording Monthly Expenses & Checking Profitability](#scenario-6-recording-monthly-expenses--checking-profitability)
   - [Scenario 7: Operating Offline During an Internet Outage](#scenario-7-operating-offline-during-an-internet-outage)
   - [Scenario 8: End-of-Day Store Closing & Data Backup](#scenario-8-end-of-day-store-closing--data-backup)
5. [Local PC MongoDB & Offline Architecture](#local-pc-mongodb--offline-architecture)

---

## System Architecture Overview

FootWear Hub operates on a **hybrid resilient architecture**:
- **Frontend**: React 19 single-page application with responsive layouts, customizable dark/light modes, and instant UI feedback.
- **Primary Database**: Local PC MongoDB (`mongodb://127.0.0.1:27017/footwear_db`) via an Express + Mongoose REST API (`http://localhost:5000/api`).
- **Resilience Engine**: Built-in IndexedDB client-side database (`mongoClient.js`) that mimics MongoDB query syntax (`find`, `insertOne`, `updateOne`, `deleteOne`), ensuring the software operates offline without interruption.
- **Barcode Engine**: Real-time camera scanner via `@zxing/browser` plus USB laser hardware scanner listener.

---

## Quick Reference: When to Use Which Option

| What you want to do | Which Section to open | Action to take |
|---|---|---|
| **Add shoe models, adjust stock counts, or print barcode tags** | **Products & Inventory** (`/products`) | Click **"+ Add Footwear"** to register a style, click **`+` / `-`** for quick size adjustments, or click the **Printer** icon for barcode stickers. |
| **Ring up a customer purchase & print receipt** | **POS Billing Terminal** (`/sales`) | Scan barcode or select shoe model & size, enter customer phone, apply discounts, and click **"Complete Sale & Print"**. |
| **Check today's sales & restock warnings** | **Dashboard** (`/`) | Review **Today's Revenue**, **Units Sold**, sales trends, and the **Low-Stock Alert List**. |
| **Process a return or refund for a customer** | **Returns & Exchanges** (`/returns`) | Search invoice number, select condition (*Restockable* vs *Damaged*), and issue refund. |
| **Check which shoe sizes sell the fastest** | **Sales Analytics** (`/analytics`) | Check the **Shoe Size Demand Distribution** and **Top-Selling Brands** charts. |
| **Check customer purchase history & contact info** | **Customer Registry** (`/customers`) | Search customer phone or name to view purchase history, contact details, total spend, and visit count. |
| **Record monthly shop rent, staff wages, or electric bill** | **Finance & Expenses** (`/finance`) | Click **"Add Expense"**, pick category (*Rent, Salary, Utilities*), enter amount, and save. |
| **Create a 15% festival discount on sneakers** | **Discounts & Promotions** (`/discounts`) | Click **"Create Discount"**, set 15% percentage off, select category *Sneakers*, and set active dates. |
| **Add a new cashier or sales staff member** | **Staff Management** (`/staff`) | Click **"Add Staff Member"**, enter name, role, and salary. |
| **Add a new footwear vendor/wholesaler** | **Suppliers & Procurement** (`/suppliers`) | Click **"Add Supplier"**, enter company name, contact phone, and supplied brands. |
| **Backup inventory & sales data** | **Store Settings & Backup** (`/settings`) | Click **"Export Database Backup (JSON)"** to download a full local backup. |

---

## The 11 Core Sections Explained

### 1. Dashboard (`/`)
*Executive control center for store owners and managers.*

#### 🎯 Key Functions
- **Real-Time KPI Cards**:
  - **Today's Revenue**: Sum of all sales recorded today.
  - **Total Orders**: Number of completed receipts today.
  - **Units Sold**: Total footwear pairs sold across all transactions today.
  - **Low Stock Styles**: Count of models where total inventory is at or below the minimum threshold.
- **Interactive Revenue Charts**:
  - Daily & weekly sales trends visualizing peak selling days and revenue growth.
- **Recent Invoices Feed**:
  - Displays the latest transactions with invoice numbers, timestamps, payment methods (Cash, Card, UPI), and customer details.
- **Low Stock Warning Alert List**:
  - Highlights exact models and sizes that need urgent restocking.

---

### 2. Products & Inventory (`/products`)
*All-in-one catalog management, size matrix tracking, quick stock adjustments, and barcode generation.*

#### 🎯 Key Functions
- **Top KPI Inventory Overview**:
  - Total Styles, Total Pairs in Stock, Low-Stock Alert Count, Out-of-Stock Count, and Total Inventory Valuation (₹).
- **Footwear Catalog Table**:
  - Lists model names, brands, categories, gender targets, selling prices, MRP, and real-time total stock.
- **Size Variant Matrix (Sizes 3 to 13)**:
  - Color-coded chips showing exact pairs available per shoe size.
- **1-Click Quick Adjustments**:
  - **`+` (Stock In)** and **`-` (Stock Out)** buttons to instantly adjust pairs per size without opening the full edit form.
- **Barcode & SKU Engine**:
  - **Auto-Generate SKU**: Generates standard footwear SKUs (e.g. `NK-RU-1001`).
  - **Camera Barcode Scanner**: Uses webcam/laptop camera to scan retail shoebox barcodes.
  - **Print Barcode Stickers**: 1-click printable retail price tag with Code-128 barcode.
- **Add / Edit Product Modal**:
  - 2-column no-scroll layout tailored for both desktop and mobile viewports.

---

### 3. POS Billing Terminal (`/sales`)
*High-speed cashier point-of-sale checkout system.*

#### 🎯 Key Functions
- **Instant Product Search & Barcode Scanning**:
  - Type model name, brand, or SKU, or use the camera / USB barcode gun to add items directly to the cart.
- **Size Picker on Selection**:
  - Promptly select shoe size upon adding to cart, displaying real-time stock availability for each size.
- **Customer CRM & History Linking**:
  - Search or register a customer by phone number to link the purchase to their account history.
- **Payment Modes**:
  - Supports **Cash**, **Card**, and **UPI / QR Code**.
- **Thermal Receipt Generator**:
  - Automatically prints clean, formatted store receipts with shop branding, itemized size breakdown, GST details, and thank-you notes.

---

### 4. Sales Analytics (`/analytics`)
*Business intelligence and performance forecasting.*

#### 🎯 Key Functions
- **Revenue & Profit Trends**:
  - Time-series charts comparing Gross Revenue, Cost of Goods Sold (COGS), and Gross Margins.
- **Top-Selling Brands & Models**:
  - Identifies bestsellers (e.g. Nike, Adidas, Puma, Bata) by units sold and revenue contribution.
- **Category Breakdown**:
  - Visual share of Sneakers, Boots, Formal, Sandals, Running, and Flats.
- **Shoe Size Demand Distribution**:
  - Identifies which shoe sizes (e.g., Size 8, 9, 10) have the highest turnover to optimize reorder quantities.

---

### 5. Returns & Exchanges (`/returns`)
*Customer return handling, refund processing, and inventory restocking.*

#### 🎯 Key Functions
- **Invoice Lookup**:
  - Find original sales by invoice number (e.g. `INV-2026-001`).
- **Return Reason & Condition Tracking**:
  - Reasons: Wrong Size, Defective, Style Mismatch, Customer Changed Mind.
  - Condition: **Restockable** (automatically returns pair to inventory) or **Damaged** (written off without restocking).
- **Refund Channels**:
  - Cash refund, Original payment method reversal, or Store Credit voucher.

---

### 6. Customer Registry (`/customers`)
*Customer relationship management and purchase history directory.*

#### 🎯 Key Functions
- **Customer Directory**:
  - Name, phone number, email address, and home/shipping address.
- **Metrics Tracking**:
  - **Total Spend (₹)**: Lifetime customer value.
  - **Visit Count**: Total number of separate transactions.
  - **Average Ticket Size (₹)**: Average purchase value.

---

### 7. Suppliers & Procurement (`/suppliers`)
*Vendor directory, footwear brand sourcing, and accounts payable.*

#### 🎯 Key Functions
- **Supplier Directory**:
  - Company/vendor name, representative contact phone, email, and warehouse location.
- **Brands Supplied Tags**:
  - Register which brands each distributor provides (e.g. Metro Distributors -> Nike, Adidas).
- **Accounts Payable / Dues Tracking**:
  - Track **Amount Due (₹)** and **Amount Paid (₹)** to manage supplier balances.

---

### 8. Finance & Expenses (`/finance`)
*Store operational expenditure and profit & loss (P&L) tracking.*

#### 🎯 Key Functions
- **Expense Recording**:
  - Categories: **Rent**, **Electricity & Utilities**, **Staff Salaries**, **Marketing & Ads**, **Packaging & Supplies**, **Maintenance**.
- **Financial Breakdown**:
  - Monthly Gross Sales vs. Total Operating Expenses = **Net Operating Profit**.

---

### 9. Discounts & Promotions (`/discounts`)
*Marketing campaign engine and seasonal sales rules.*

#### 🎯 Key Functions
- **Discount Types**:
  - **Percentage Off (e.g. 15% OFF)** or **Fixed Cash Off (e.g. ₹500 OFF)**.
- **Scope Targeting**:
  - Apply across **All Footwear**, specific **Categories** (e.g. Sneakers only), or specific **Brands**.
- **Campaign Scheduling**:
  - Start Date & End Date controls for festival and seasonal sales.

---

### 10. Staff Management (`/staff`)
*Store personnel directory, roles, and payroll records.*

#### 🎯 Key Functions
- **Staff Directory**:
  - Employee name, phone number, role, salary, and joining date.
- **Role Assignments**:
  - **Cashier**, **Store Manager**, **Sales Executive**, **Inventory Specialist**.

---

### 11. Store Settings & Backup (`/settings`)
*Shop legal profile, tax setup, and database backups.*

#### 🎯 Key Functions
- **Shop Profile & Invoicing Branding**:
  - Legal business name, contact phone, receipt email, GST identification number (GSTIN), and physical address printed on receipts.
- **Tax & Inventory Defaults**:
  - Configurable default GST percentage (e.g., 12% or 18%).
  - Configurable low-stock warning threshold.
- **Database Backup & Restore**:
  - **Export Database Backup (JSON)**: 1-click full dump of your MongoDB data.
  - **Restore Backup**: Upload a JSON dump to restore all collections.

---

## 🏪 Real-World Retail Scenarios & Step-by-Step Flows

### Scenario 1: Receiving New Stock from a Supplier
**Situation**: A delivery truck arrives from *Apex Footwear Distributors* with 30 boxes of *Nike Air Zoom Pegasus* (10 pairs of Size 8, 15 pairs of Size 9, 5 pairs of Size 10).

**Step-by-Step Flow**:
1. Open **Products & Inventory** (`/products`).
2. Click **"+ Add Footwear"**.
3. Enter Model Name: `Air Zoom Pegasus` and Brand: `Nike`.
4. Select Category: `Running` and Gender: `Men`.
5. Enter Cost Price: `₹4,500` and Selling Price: `₹7,999`.
6. In the **Barcode / SKU** box, click **"Scan Box with Camera"** and hold the retail shoebox barcode in front of the webcam (or click **"Auto SKU"** to generate `NK-RU-1001`).
7. In the **Size Matrix**, enter `10` under **Sz 8**, `15` under **Sz 9**, and `5` under **Sz 10**.
8. Click **"Save Footwear with Barcode"**.
9. *Result*: The style is saved directly into MongoDB, and stock is ready for sale at the cash counter.

---

### Scenario 2: Customer Walk-in Purchase & Billing at Counter
**Situation**: A customer enters the shop, tries on *Nike Air Zoom Pegasus Size 9*, likes the fit, and walks to the cash counter to purchase via UPI QR Code.

**Step-by-Step Flow**:
1. Open **POS Billing Terminal** (`/sales`).
2. The cashier scans the barcode on the shoebox using the USB scanner or webcam scanner.
3. The terminal instantly adds `Air Zoom Pegasus (Size 9)` to the active cart.
4. Cashier asks: *"Are you registered in our customer registry?"*
   - Types customer phone: `9876543210`.
   - If existing customer, system loads details: *"Welcome back, Rajesh!"*.
5. Cashier selects **UPI** payment mode card and shows the store QR code.
6. Customer pays, and cashier clicks **"Complete Sale & Print Receipt"**.
7. *Result*: 
   - Size 9 inventory automatically decrements from 15 to 14 pairs in MongoDB.
   - A clean receipt prints with store branding and GST details.
   - Rajesh's purchase history is updated with this transaction.

---

### Scenario 3: Quick 1-Click Size Restocking & Inventory Adjustments
**Situation**: 5 extra pairs of Size 8 Puma shoes arrive in a quick replenishment batch and need to be added to inventory without editing the entire product form.

**Step-by-Step Flow**:
1. Open **Products & Inventory** (`/products`).
2. Find the Puma style in the table.
3. Click the **"+" (Stock In)** button on the row.
4. Select **Size 8**, enter quantity **5**, and click **"Confirm Stock In"**.
5. *Result*: Size 8 count immediately increases by 5 pairs in MongoDB.

---

### Scenario 4: Customer Return & Size Exchange
**Situation**: A customer bought a pair of shoes yesterday (Invoice `INV-2026-001`), but finds Size 8 too tight and wants to exchange it for Size 9.

**Step-by-Step Flow**:
1. Open **Returns & Exchanges** (`/returns`).
2. Type `INV-2026-001` in the Invoice Search bar.
3. Select the returned shoe item.
4. Choose Return Reason: `Wrong Size / Fit Issue`.
5. Select Item Condition: `Restockable (Unworn / Box Intact)`.
6. Select Refund / Exchange Method: `Store Credit / Exchange`.
7. Click **"Process Return"**.
8. *Result*:
   - The returned Size 8 pair is automatically added back to active inventory.
   - Cashier switches to POS Terminal and rings up Size 9 using the issued store credit.

---

### Scenario 5: Launching a Weekend Discount Campaign
**Situation**: The store manager wants to run a *"Diwali Mega Sale"* giving **15% OFF on all Running Shoes** from Friday to Sunday.

**Step-by-Step Flow**:
1. Open **Discounts & Promotions** (`/discounts`).
2. Click **"Create Discount"**.
3. Enter Campaign Name: `Diwali Running Special`.
4. Set Discount Type: `Percentage (%)` and Value: `15`.
5. Set Target Scope: `Category -> Running`.
6. Set Start Date and End Date.
7. Click **"Save Promotion"**.
8. *Result*: When cashiers ring up any Running shoe at the POS terminal during those dates, the 15% discount is automatically deducted without needing manual math.

---

### Scenario 6: Recording Monthly Expenses & Checking Profitability
**Situation**: It is the 1st of the month. The store owner pays the shop electricity bill (₹3,800) and staff salaries (₹32,000) and wants to check net profit.

**Step-by-Step Flow**:
1. Open **Finance & Expenses** (`/finance`).
2. Click **"Add Expense"**.
3. Select Category: `Electricity & Utilities`, Amount: `₹3,800`, Description: `Shop power bill - September`. Click Save.
4. Click **"Add Expense"** again.
5. Select Category: `Staff Salaries`, Amount: `₹32,000`, Description: `September payroll for cashiers & sales staff`. Click Save.
6. Check the **Profit & Loss Summary Card**:
   - Total Gross Revenue: `₹1,45,000`
   - Total Operating Expenses: `₹35,800`
   - Net Profit: `₹1,09,200` (75.3% Net Margin).

---

### Scenario 7: Operating Offline During an Internet Outage
**Situation**: The shopping area's fiber internet line is accidentally cut during construction, cutting off connections for 4 hours.

**Step-by-Step Flow**:
1. FootWear Hub's network monitor immediately detects the disconnection and shows the green **"Offline Mode (Local MongoDB Active)"** badge.
2. Cashiers continue scanning shoeboxes, creating invoices, applying loyalty discounts, and printing receipts without any error or pause.
3. Every transaction is written directly to the local PC's IndexedDB / MongoDB engine.
4. When internet returns, the system automatically continues operation without any duplicate invoices or dropped sales.

---

### Scenario 8: End-of-Day Store Closing & Data Backup
**Situation**: The store owner is closing the shop at 9:30 PM and wants to verify the day's sales and download a secure backup of all data.

**Step-by-Step Flow**:
1. Open **Dashboard** (`/`):
   - Review **Today's Revenue** (e.g. ₹68,450 across 18 transactions).
   - Review **Low Stock Warnings** to prepare vendor reorders for tomorrow.
2. Open **Store Settings & Backup** (`/settings`).
3. Scroll to **Database Backup & Restore**.
4. Click **"Export Database Backup (JSON)"**.
5. *Result*: A file named `footwearhub_mongodb_dump_2026-08-24.json` is saved to your computer containing all product catalogs, stock levels, sales history, customer records, and settings.

---

## Local PC MongoDB & Offline Architecture

```
                    ┌──────────────────────────────────────────────┐
                    │          React Frontend (Vite)              │
                    │   (State Management: AppContext.jsx)         │
                    └───────┬──────────────────────────────┬───────┘
                            │                              │
          [Primary: HTTP REST API]              [Fallback: Client Engine]
                            ▼                              ▼
             ┌─────────────────────────┐     ┌────────────────────────────┐
             │ Express Backend Server  │     │ IndexedDB Mongo Client     │
             │   (server/server.js)    │     │   (src/db/mongoClient.js)  │
             └─────────────┬───────────┘     └────────────────────────────┘
                           │
                           ▼
             ┌─────────────────────────┐
             │ Local PC MongoDB Driver │
             │ mongodb://127.0.0.1     │
             │  Database: footwear_db  │
             └─────────────────────────┘
```
