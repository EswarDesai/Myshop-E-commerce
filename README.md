# My Shop — Modular E-Commerce Web Application

A lightweight, modular e-commerce storefront and admin dashboard built with **HTML5**, **Tailwind CSS (Play CDN)**, **vanilla JavaScript**, and **Supabase** (PostgreSQL, Auth, and RPC).

## Features

- **Storefront (`index.html`, `js/shop.js`)**
  - Dynamic product grid with live stock indicators and out-of-stock guards
  - Slide-out cart drawer with quantity/stock checks and `localStorage` persistence
  - Login-gated cart and checkout flow
  - Customer logout that clears auth state and cart data
  - Atomic order placement and stock deduction via the `place_order_and_deduct_stock` Supabase RPC
- **Authentication (`login.html`, `js/auth.js`)**
  - Customer mobile OTP login with a `DEMO_OTP_MODE` toggle for local testing
  - Admin email/password sign-in verified against the `admin_users` table
- **Admin Dashboard (`admin.html`, `js/admin.js`)**
  - Protected session and role verification before loading data
  - Product CRUD (add products, update stock, delete listings)
  - Order management and status updates (`Pending`, `Shipped`, `Delivered`)

## Project Structure

```text
.
├── index.html
├── login.html
├── admin.html
├── css/
│   └── styles.css
└── js/
    ├── config.js
    ├── shop.js
    ├── auth.js
    └── admin.js
