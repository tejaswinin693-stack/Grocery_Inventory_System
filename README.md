# FreshMart — Grocery Shop Inventory and Sales Management System

A complete, beginner-friendly web application built with **Python Flask**, **SQLite**, **HTML**, **CSS**, and **JavaScript** for managing a small grocery shop or supermarket.

## Features
- **Admin Login & Dashboard** (`admin` / `admin123`)
- **Grocery Categories:** Rice, Pulses, Milk & Dairy, Vegetables, Fruits, Snacks, Beverages, Household Essentials
- **Units:** `kg`, `gram`, `litre`, `packet`, `bottle`, `piece`
- **Expiry Date Tracking:** Highlights products expiring within 7 days or already expired
- **Low-Stock Alerts:** Alerts on the dashboard and sidebar when stock falls below threshold
- **Billing & Automatic Stock Reduction:** Prevents sales when stock is insufficient, calculates totals automatically, deducts stock, and generates **printable customer bills**
- **Daily & Monthly Sales Reports:** View revenue and transaction history by day, by month, or all time
- **Runs on Port 5001** (does not conflict with `Digital_Inventory_System` on port 5000)

## How to Run and Open in Chrome
1. Open **Command Prompt** or **PowerShell**.
2. Go to the grocery project folder:
   ```powershell
   cd C:\Users\tejas\OneDrive\Desktop\Grocery_Inventory_System
   ```
3. Install requirements (only needed once):
   ```powershell
   pip install -r requirements.txt
   ```
4. Start the server:
   ```powershell
   python app.py
   ```
5. Open **Google Chrome** and go to:
   `http://127.0.0.1:5001`
6. Log in with:
   - **Username:** `admin`
   - **Password:** `admin123`
