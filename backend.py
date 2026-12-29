from fastapi import FastAPI, HTTPException, File, UploadFile, Form
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import os
import shutil
import sqlite3
import random
import logging
import requests
from datetime import datetime, timedelta
from typing import Optional

app = FastAPI(title="Pixora Backend API")

DB_NAME = "pixora.db"
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# ---------------- SMS CONFIG (Fast2SMS) ----------------
FAST2SMS_API_KEY = os.getenv("FAST2SMS_API_KEY", "").strip()

def send_sms(mobile: str, message: str):
    if not FAST2SMS_API_KEY:
        return {"sent": False, "mode": "demo"}

    url = "https://www.fast2sms.com/dev/bulkV2"
    payload = {
        "route": "q",
        "message": message,
        "language": "english",
        "flash": 0,
        "numbers": mobile,
    }
    headers = {
        "authorization": FAST2SMS_API_KEY,
        "Content-Type": "application/json"
    }
    try:
        res = requests.post(url, json=payload, headers=headers, timeout=10)
        res.raise_for_status()
        result = res.json()
    except requests.RequestException:
        logging.exception("Fast2SMS request failed")
        return {"sent": False, "mode": "fast2sms"}
    except ValueError:
        logging.exception("Fast2SMS returned invalid JSON")
        return {"sent": False, "mode": "fast2sms"}

    if not isinstance(result, dict) or not result.get("return"):
        logging.error("Fast2SMS rejected the SMS request")
        return {"sent": False, "mode": "fast2sms"}

    return {"sent": True, "mode": "fast2sms"}

# ---------------- DATABASE SETUP ----------------
def init_db():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()

    # Users table
    c.execute("""
        CREATE TABLE IF NOT EXISTS users (
            mobile TEXT PRIMARY KEY,
            role TEXT DEFAULT 'user',
            otp TEXT,
            vip_active INTEGER DEFAULT 0,
            admin_sub_expiry TEXT
        )
    """)

    # Orders table
    c.execute("""
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            mobile TEXT,
            item_name TEXT,
            price INTEGER,
            shop TEXT,
            status TEXT,
            created_at TEXT
        )
    """)

    # Reviews table
    c.execute("""
        CREATE TABLE IF NOT EXISTS reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            shop TEXT,
            mobile TEXT,
            stars INTEGER,
            comment TEXT,
            created_at TEXT,
            media_path TEXT
        )
    """)
    try:
        c.execute("ALTER TABLE reviews ADD COLUMN media_path TEXT")
    except sqlite3.OperationalError:
        pass  # column already exists

    # Notifications table
    c.execute("""
        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            message TEXT,
            created_at TEXT
        )
    """)

    # Products table
    c.execute("""
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            category TEXT,
            price INTEGER,
            shop TEXT,
            wall_color TEXT
        )
    """)

    # Default products insert pannalam (first time mattum)
    c.execute("SELECT COUNT(*) FROM products")
    if c.fetchone()[0] == 0:
        default_products = [
            ("Royal Gold Teak Frame (12x18)", "Frames", 899, "A1 Frame Studio", "Cream / White"),
            ("LED Infinity Couple Frame", "Frames", 1299, "A1 Frame Studio", "Dark / Grey"),
            ("Minimalist Black Matte Frame", "Frames", 599, "A1 Frame Studio", "Pastel / Yellow"),
            ("Ocean Wave Resin Wall Clock", "Resin Arts", 1850, "Royal Resin Arts", "White / Blue"),
            ("Customised Name Keychain Set", "Customised Gifts", 349, "Royal Resin Arts", "Any"),
            ("AI Pencil Sketch Portrait A3", "AI Pencil Art", 750, "Pixel Magic Gifts", "Any"),
            ("Ferrero Rocher Love Bouquet", "Chocolates", 1199, "Pixel Magic Gifts", "Any"),
            ("Best Friends Memory Mug", "Friends", 299, "Pixel Magic Gifts", "Any"),
            ("Anniversary Couple Combo Box", "Anniversary", 1999, "A1 Frame Studio", "Any"),
            ("Kids Superhero Photo Frame", "Kids", 649, "Pixel Magic Gifts", "Any"),
            ("Birthday Neon Photo Lamp", "Birthday", 999, "Royal Resin Arts", "Any"),
        ]
        c.executemany(
            "INSERT INTO products (name, category, price, shop, wall_color) VALUES (?, ?, ?, ?, ?)",
            default_products
        )

    conn.commit()
    conn.close()

init_db()

# ---------------- REQUEST MODELS ----------------
class OTPRequest(BaseModel):
    mobile: str
    role: str = "user"

class OTPVerify(BaseModel):
    mobile: str
    otp: str

class OrderCreate(BaseModel):
    mobile: str
    item_name: str
    price: int
    shop: str

class SubscriptionRequest(BaseModel):
    mobile: str
    days: int = 30

class NotificationCreate(BaseModel):
    message: str

class ProductCreate(BaseModel):
    name: str
    category: str
    price: int
    shop: str
    wall_color: str = "Any"

class OrderStatusUpdate(BaseModel):
    status: str

class ProductPriceUpdate(BaseModel):
    price: int

# ---------------- API ENDPOINTS ----------------

@app.get("/")
def home():
    return {"status": "Pixora Backend Running!"}

# 1. Send OTP (Real SMS + Demo Fallback)
@app.post("/auth/send-otp")
def send_otp(req: OTPRequest):
    if len(req.mobile) != 10 or not req.mobile.isdigit():
        raise HTTPException(status_code=400, detail="Invalid 10-digit mobile number")

    otp = str(random.randint(1000, 9999))
    sms_text = f"Your Pixora login OTP is {otp}. Do not share it with anyone."
    sms_status = send_sms(req.mobile, sms_text)
    if sms_status["mode"] == "fast2sms" and not sms_status["sent"]:
        raise HTTPException(
            status_code=502,
            detail="Fast2SMS did not accept the OTP. Check the API key, account balance, and delivery status.",
        )

    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("""
        INSERT INTO users (mobile, role, otp) VALUES (?, ?, ?)
        ON CONFLICT(mobile) DO UPDATE SET otp=excluded.otp, role=excluded.role
    """, (req.mobile, req.role, otp))
    conn.commit()
    conn.close()

    result = {"message": "OTP sent successfully", "sms_sent": sms_status["sent"]}
    if sms_status["mode"] == "demo":
        result["demo_otp"] = otp
    return result

# 2. Verify OTP
@app.post("/auth/verify-otp")
def verify_otp(req: OTPVerify):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("SELECT role, otp, vip_active, admin_sub_expiry FROM users WHERE mobile=?", (req.mobile,))
    row = c.fetchone()
    conn.close()

    if not row or row[1] != req.otp:
        raise HTTPException(status_code=401, detail="Invalid OTP")

    return {
        "verified": True,
        "mobile": req.mobile,
        "role": row[0],
        "vip_active": bool(row[2]),
        "admin_sub_expiry": row[3]
    }

# 3. Activate Admin Subscription
@app.post("/admin/activate-subscription")
def activate_admin_sub(req: SubscriptionRequest):
    expiry = (datetime.now() + timedelta(days=req.days)).strftime("%Y-%m-%d %H:%M:%S")
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("UPDATE users SET admin_sub_expiry=? WHERE mobile=?", (expiry, req.mobile))
    conn.commit()
    conn.close()
    return {"message": "Admin subscription activated", "expiry": expiry}

# 4. Activate User VIP
@app.post("/user/activate-vip/{mobile}")
def activate_vip(mobile: str):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("UPDATE users SET vip_active=1 WHERE mobile=?", (mobile,))
    conn.commit()
    conn.close()
    return {"message": "VIP activated", "vip_active": True}

# 5. Place Order (Real SMS Alert)
@app.post("/orders")
def create_order(order: OrderCreate):
    now = datetime.now().strftime("%d %b %Y, %I:%M %p")
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("""
        INSERT INTO orders (mobile, item_name, price, shop, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (order.mobile, order.item_name, order.price, order.shop, "Confirmed (SMS Sent)", now))
    conn.commit()
    conn.close()

    sms_text = f"Pixora Order Confirmed! Item: {order.item_name} (Rs.{order.price}) from {order.shop}. Thank you!"
    send_sms(order.mobile, sms_text)

    return {"message": f"Order confirmed! SMS alert sent to +91 {order.mobile}"}

# 6. Get Orders for a User
@app.get("/orders/{mobile}")
def get_user_orders(mobile: str):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("SELECT item_name, price, shop, status, created_at FROM orders WHERE mobile=? ORDER BY id DESC", (mobile,))
    rows = c.fetchall()
    conn.close()
    return [{"item": r[0], "price": r[1], "shop": r[2], "status": r[3], "time": r[4]} for r in rows]

# 7. Add Review with Photo / Video Upload
@app.post("/reviews")
async def add_review(
    shop: str = Form(...),
    mobile: str = Form(...),
    stars: int = Form(...),
    comment: str = Form(...),
    media: Optional[UploadFile] = File(None)
):
    now = datetime.now().strftime("%Y-%m-%d")
    media_path = None

    if media and media.filename:
        ext = os.path.splitext(media.filename)[1]
        filename = f"{datetime.now().strftime('%Y%m%d%H%M%S')}_{random.randint(100,999)}{ext}"
        file_location = os.path.join(UPLOAD_DIR, filename)
        with open(file_location, "wb") as buffer:
            shutil.copyfileobj(media.file, buffer)
        media_path = f"/uploads/{filename}"

    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("""
        INSERT INTO reviews (shop, mobile, stars, comment, created_at, media_path)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (shop, mobile, stars, comment, now, media_path))
    conn.commit()
    conn.close()
    return {"message": "Review added successfully", "media_path": media_path}

# 8. Get All Reviews (with media_path)
@app.get("/reviews")
def get_reviews():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("SELECT shop, mobile, stars, comment, created_at, media_path FROM reviews ORDER BY id DESC")
    rows = c.fetchall()
    conn.close()
    return [
        {"shop": r[0], "user": r[1], "stars": r[2], "comment": r[3], "date": r[4], "media_path": r[5]}
        for r in rows
    ]

# 9. Notifications
@app.post("/notifications")
def post_notification(notif: NotificationCreate):
    now = datetime.now().strftime("%d %b %Y, %I:%M %p")
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("INSERT INTO notifications (message, created_at) VALUES (?, ?)", (notif.message, now))
    conn.commit()
    conn.close()
    return {"message": "Notification broadcasted"}

@app.get("/notifications")
def get_notifications():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("SELECT message, created_at FROM notifications ORDER BY id DESC LIMIT 10")
    rows = c.fetchall()
    conn.close()
    return [{"message": r[0], "time": r[1]} for r in rows]

# 10. Get All Products (Live from DB)
@app.get("/products")
def get_products():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("SELECT id, name, category, price, shop, wall_color FROM products ORDER BY id DESC")
    rows = c.fetchall()
    conn.close()
    return [
        {"id": r[0], "name": r[1], "category": r[2], "price": r[3], "shop": r[4], "wall_color": r[5]}
        for r in rows
    ]

# 11. Admin: Add New Product
@app.post("/products")
def add_product(prod: ProductCreate):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute(
        "INSERT INTO products (name, category, price, shop, wall_color) VALUES (?, ?, ?, ?, ?)",
        (prod.name, prod.category, prod.price, prod.shop, prod.wall_color)
    )
    conn.commit()
    conn.close()
    return {"message": f"Product '{prod.name}' added successfully!"}

# 12. Admin: Delete Product
@app.delete("/products/{product_id}")
def delete_product(product_id: int):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("DELETE FROM products WHERE id=?", (product_id,))
    conn.commit()
    conn.close()
    return {"message": "Product deleted!"}

# 13. Admin: View ALL Orders
@app.get("/admin/orders")
def get_all_orders():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("SELECT id, mobile, item_name, price, shop, status, created_at FROM orders ORDER BY id DESC")
    rows = c.fetchall()
    conn.close()
    return [
        {"id": r[0], "mobile": r[1], "item": r[2], "price": r[3], "shop": r[4], "status": r[5], "time": r[6]}
        for r in rows
    ]

# 14. Admin: Update Order Status
@app.put("/admin/orders/{order_id}")
def update_order_status(order_id: int, req: OrderStatusUpdate):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("UPDATE orders SET status=? WHERE id=?", (req.status, order_id))
    conn.commit()
    conn.close()
    return {"message": f"Order #{order_id} updated to {req.status}"}

# 15. Admin: Update Product Price
@app.put("/products/{product_id}")
def update_product_price(product_id: int, req: ProductPriceUpdate):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("UPDATE products SET price=? WHERE id=?", (req.price, product_id))
    conn.commit()
    conn.close()
    return {"message": f"Product #{product_id} price updated to ₹{req.price}!"}