import sqlite3
from datetime import date, timedelta
from pathlib import Path
from werkzeug.security import generate_password_hash

DB_PATH = Path(__file__).resolve().parent / "grocery_inventory.db"

CATEGORIES = [
    "Rice",
    "Pulses",
    "Milk & Dairy",
    "Vegetables",
    "Fruits",
    "Snacks",
    "Beverages",
    "Household Essentials",
]

UNITS = ["kg", "gram", "litre", "packet", "bottle", "piece"]


def get_db_connection():
    """Create and return a SQLite database connection with row factory."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db():
    """Initialize database tables and seed default admin and sample grocery products."""
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            full_name TEXT NOT NULL
        );
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_code TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            price REAL NOT NULL CHECK(price >= 0),
            stock_quantity REAL NOT NULL CHECK(stock_quantity >= 0),
            unit TEXT NOT NULL DEFAULT 'kg',
            low_stock_threshold REAL NOT NULL DEFAULT 5,
            expiry_date TEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS sales (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            bill_number TEXT UNIQUE NOT NULL,
            customer_name TEXT NOT NULL DEFAULT 'Walk-in Customer',
            total_amount REAL NOT NULL CHECK(total_amount >= 0),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS sale_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sale_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            product_code TEXT NOT NULL,
            product_name TEXT NOT NULL,
            quantity REAL NOT NULL CHECK(quantity > 0),
            unit TEXT NOT NULL,
            unit_price REAL NOT NULL CHECK(unit_price >= 0),
            subtotal REAL NOT NULL CHECK(subtotal >= 0),
            FOREIGN KEY (sale_id) REFERENCES sales (id) ON DELETE CASCADE,
            FOREIGN KEY (product_id) REFERENCES products (id)
        );
        """
    )

    # Seed default admin user
    existing_admin = cursor.execute(
        "SELECT id FROM users WHERE username = ?", ("admin",)
    ).fetchone()
    if not existing_admin:
        cursor.execute(
            "INSERT INTO users (username, password_hash, full_name) VALUES (?, ?, ?)",
            ("admin", generate_password_hash("admin123"), "Grocery Shop Owner"),
        )

    # Seed realistic sample grocery products if empty
    product_count = cursor.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    if product_count == 0:
        today = date.today()
        sample_products = [
            ("GRC-101", "India Gate Basmati Rice", "Rice", 110.00, 40, "kg", 10, (today + timedelta(days=180)).isoformat()),
            ("GRC-102", "Toor Dal (Arhar)", "Pulses", 145.00, 25, "kg", 8, (today + timedelta(days=150)).isoformat()),
            ("GRC-103", "Amul Taaza Fresh Milk", "Milk & Dairy", 54.00, 12, "litre", 15, (today + timedelta(days=3)).isoformat()),
            ("GRC-104", "Fresh Farm Tomatoes", "Vegetables", 40.00, 18, "kg", 5, (today + timedelta(days=4)).isoformat()),
            ("GRC-105", "Shimla Apples", "Fruits", 160.00, 4, "kg", 6, (today + timedelta(days=7)).isoformat()),
            ("GRC-106", "Lay's Classic Salted Chips", "Snacks", 20.00, 50, "packet", 12, (today + timedelta(days=90)).isoformat()),
            ("GRC-107", "Tata Tea Gold", "Beverages", 135.00, 22, "packet", 6, (today + timedelta(days=240)).isoformat()),
            ("GRC-108", "Coca-Cola Soft Drink", "Beverages", 45.00, 30, "bottle", 10, (today + timedelta(days=120)).isoformat()),
            ("GRC-109", "Surf Excel Detergent Bar", "Household Essentials", 25.00, 3, "piece", 8, (today + timedelta(days=365)).isoformat()),
            ("GRC-110", "Fortune Sunflower Oil", "Household Essentials", 140.00, 16, "litre", 5, (today + timedelta(days=200)).isoformat()),
            ("GRC-111", "Amul Butter (100g)", "Milk & Dairy", 58.00, 9, "packet", 10, (today + timedelta(days=14)).isoformat()),
            ("GRC-112", "Organic Moong Dal", "Pulses", 130.00, 15, "kg", 5, (today + timedelta(days=160)).isoformat()),
        ]
        cursor.executemany(
            """
            INSERT INTO products (product_code, name, category, price, stock_quantity, unit, low_stock_threshold, expiry_date)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            sample_products,
        )

    conn.commit()
    conn.close()
