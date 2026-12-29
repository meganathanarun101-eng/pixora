import streamlit as st
from PIL import Image, ImageOps, ImageFilter, ImageEnhance
import qrcode
from io import BytesIO
import requests
from datetime import datetime

API_URL = "http://127.0.0.1:8000"

# ---------------- PAGE CONFIG ----------------
st.set_page_config(
    page_title="Pixora - Full Stack App",
    page_icon="🖼️",
    layout="wide",
    initial_sidebar_state="expanded"
)

# ---------------- SESSION STATE INIT ----------------
if "page" not in st.session_state:
    st.session_state.page = "get_started"
if "logged_in" not in st.session_state:
    st.session_state.logged_in = False
if "role" not in st.session_state:
    st.session_state.role = "user"
if "user_mobile" not in st.session_state:
    st.session_state.user_mobile = ""
if "otp_sent" not in st.session_state:
    st.session_state.otp_sent = False
if "theme" not in st.session_state:
    st.session_state.theme = "Dark"
if "language" not in st.session_state:
    st.session_state.language = "English"
if "admin_sub_expiry" not in st.session_state:
    st.session_state.admin_sub_expiry = None
if "vip_status" not in st.session_state:
    st.session_state.vip_status = False
if "recent_watch" not in st.session_state:
    st.session_state.recent_watch = []
if "selected_category" not in st.session_state:
    st.session_state.selected_category = "Frames"

# ---------------- MULTI-LANGUAGE TEXT ----------------
TEXT = {
    "English": {
        "welcome": "Welcome to Pixora",
        "tagline": "Custom Frames, Resin Arts, AI Pencil Art & Wedding Pre-Booking",
        "get_started": "Get Started 🚀",
        "home": "🏠 Home",
        "shops": "🏪 Shops",
        "wall_detect": "🧱 AI Wall Frame Match",
        "ai_art": "🎨 AI Pencil Art & Collage",
        "wedding": "💍 Wedding Pre-Booking",
        "reviews": "⭐ Ratings & Reviews",
        "vip": "👑 VIP Subscription (QR)",
        "profile": "👤 Profile & Orders",
        "help": "❓ Help Center",
        "admin": "🛠️ Admin Dashboard"
    },
    "தமிழ்": {
        "welcome": "பிக்சோராவிற்கு வரவேற்கிறோம்",
        "tagline": "ஃபிரேம்கள், ரெசின் ஆர்ட், AI பென்சில் ஆர்ட் & வெட்டிங் புக்கிங்",
        "get_started": "தொடங்கவும் 🚀",
        "home": "🏠 முகப்பு",
        "shops": "🏪 கடைகள்",
        "wall_detect": "🧱 சுவர் ஃபிரேம் தேர்வு",
        "ai_art": "🎨 AI ஆர்ட் & கொலாஜ்",
        "wedding": "💍 திருமண முன்பதிவு",
        "reviews": "⭐ மதிப்பீடுகள்",
        "vip": "👑 VIP சந்தா (QR)",
        "profile": "👤 சுயவிவரம் & ஆர்டர்கள்",
        "help": "❓ உதவி மையம்",
        "admin": "🛠️ அட்மின் பேனல்"
    }
}
T = TEXT[st.session_state.language]

# ---------------- SAMPLE DATA ----------------
CATEGORIES = [
    "Frames", "Customised Gifts", "Resin Arts", "AI Pencil Art",
    "Anniversary", "Birthday", "Love", "Kids", "Friends", "Chocolates", "Couples Combo"
]

SHOPS = {
    "A1 Frame Studio": {
        "owner": "Karthik R",
        "phone": "+91 98765 43210",
        "address": "12, Gandhi Road, Edappadi, Tamil Nadu - 637101",
        "hours": "9:30 AM - 9:00 PM",
        "rating": 4.8,
        "categories": ["Frames", "Anniversary", "Couples Combo"],
        "about": "Specialist in teak wood frames, LED frames, and wall collage setups."
    },
    "Royal Resin Arts": {
        "owner": "Divya S",
        "phone": "+91 91234 56789",
        "address": "45, Main Bazaar, Salem, Tamil Nadu - 636001",
        "hours": "10:00 AM - 8:30 PM",
        "rating": 4.6,
        "categories": ["Resin Arts", "Customised Gifts", "Love", "Birthday"],
        "about": "Handcrafted resin clocks, keychains, wedding preservation & name plates."
    },
    "Pixel Magic Gifts": {
        "owner": "Suresh M",
        "phone": "+91 90001 22334",
        "address": "8, Temple Street, Erode, Tamil Nadu - 638001",
        "hours": "9:00 AM - 9:30 PM",
        "rating": 4.7,
        "categories": ["Chocolates", "Kids", "Friends", "AI Pencil Art"],
        "about": "Custom mugs, chocolate bouquets, hampers & AI portrait sketching."
    }
}

# ---------------- THEME STYLING ----------------
def apply_theme(theme):
    bg, card, text, accent = ("#0E1117", "#1A1F2B", "#F0F2F6", "#FF4B91") if theme == "Dark" else ("#F8F9FC", "#FFFFFF", "#1E293B", "#E11D48")
    st.markdown(f"""
        <style>
        .stApp {{ background-color: {bg}; color: {text}; }}
        .pixora-card {{
            background-color: {card};
            padding: 18px;
            border-radius: 14px;
            border: 1px solid rgba(150,150,150,0.2);
            margin-bottom: 14px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.08);
        }}
        .badge {{
            display: inline-block; padding: 4px 10px; border-radius: 20px;
            font-size: 12px; font-weight: bold; background-color: {accent}; color: white; margin-right: 6px;
        }}
        .hero-title {{
            font-size: 46px; font-weight: 800;
            background: linear-gradient(90deg, #FF4B91, #7C3AED);
            -webkit-background-clip: text; -webkit-text-fill-color: transparent;
        }}
        </style>
    """, unsafe_allow_html=True)

apply_theme(st.session_state.theme)

def generate_upi_qr(amount, note="Pixora VIP"):
    upi_url = f"upi://pay?pa=pixora.startup@upi&pn=Pixora&am={amount}&cu=INR&tn={note}"
    qr = qrcode.make(upi_url)
    buf = BytesIO()
    qr.save(buf, format="PNG")
    buf.seek(0)
    return buf

# ---------------- PAGE 1: GET STARTED ----------------
if st.session_state.page == "get_started":
    col1, col2 = st.columns([1.3, 1])
    with col1:
        st.markdown(f'<p class="hero-title">{T["welcome"]}</p>', unsafe_allow_html=True)
        st.subheader(T["tagline"])
        st.write("Discover curated **Photo Frames**, **Resin Arts**, **AI Pencil Sketches**, **Wedding Photoshoot Pre-Bookings**, and **Local Gift Shops**—all connected to a live database.")
        if st.button(T["get_started"], type="primary"):
            st.session_state.page = "login"
            st.rerun()
    with col2:
        st.markdown("""
        <div class="pixora-card">
            <h3>✨ Why Pixora?</h3>
            <ul>
                <li>🧱 AI Wall Color Frame Matcher</li>
                <li>🎨 Instant Photo to Pencil Art & Collage</li>
                <li>📲 Backend-Verified Mobile OTP Login</li>
                <li>👑 Live VIP QR Subscription & Admin Panel</li>
                <li>🌐 Tamil & English Support</li>
            </ul>
        </div>
        """, unsafe_allow_html=True)

# ---------------- PAGE 2: LOGIN (API CONNECTED) ----------------
elif st.session_state.page == "login":
    st.title("🔐 Pixora Login")
    col1, col2 = st.columns([1, 1])
    with col1:
        role_choice = st.radio("Select Account Type", ["User", "Admin (Shop Owner)"], horizontal=True)
        role_val = "admin" if "Admin" in role_choice else "user"
        mobile = st.text_input("Mobile Number (+91)", placeholder="9876543210", max_chars=10)

        if st.button("Send OTP 📩"):
            try:
                res = requests.post(f"{API_URL}/auth/send-otp", json={"mobile": mobile, "role": role_val})
                if res.status_code == 200:
                    data = res.json()
                    if "demo_otp" in data:
                        st.session_state.otp_sent = True
                        st.success(f"Demo OTP: **{data['demo_otp']}**")
                    elif data.get("sms_sent"):
                        st.session_state.otp_sent = True
                        st.success(f"OTP sent to +91 {mobile}!")
                    else:
                        st.session_state.otp_sent = False
                        st.error("SMS was not sent. Check the backend configuration and Fast2SMS dashboard.")
                else:
                    st.session_state.otp_sent = False
                    st.error(res.json().get("detail", "Error sending OTP"))
            except Exception as e:
                st.error(f"Backend connect aagala! `uvicorn backend:app --reload` run aagutha nu check pannunga. ({e})")

        if st.session_state.otp_sent:
            entered_otp = st.text_input("Enter 4-digit OTP", max_chars=4)
            if st.button("Verify & Login ✅", type="primary"):
                res = requests.post(f"{API_URL}/auth/verify-otp", json={"mobile": mobile, "otp": entered_otp})
                if res.status_code == 200:
                    data = res.json()
                    st.session_state.logged_in = True
                    st.session_state.user_mobile = data["mobile"]
                    st.session_state.role = data["role"]
                    st.session_state.vip_status = data["vip_active"]
                    st.session_state.admin_sub_expiry = data["admin_sub_expiry"]
                    st.session_state.page = "app"
                    st.rerun()
                else:
                    st.error("Invalid OTP. Try again.")

    with col2:
        st.markdown("""
        <div class="pixora-card">
            <h4>🛡️ Live Database Connected</h4>
            <p>OTP, Products, Orders, Reviews, Notifications, and Subscriptions are saved directly in <b>pixora.db</b>.</p>
        </div>
        """, unsafe_allow_html=True)

# ---------------- MAIN APP ----------------
elif st.session_state.page == "app":
    # Fetch live products & notifications from backend DB
    try:
        PRODUCTS = requests.get(f"{API_URL}/products").json()
    except:
        PRODUCTS = []

    try:
        notifs = requests.get(f"{API_URL}/notifications").json()
    except:
        notifs = []

    with st.sidebar:
        st.markdown("## 🖼️ **Pixora**")
        st.session_state.theme = "Dark" if st.toggle("Dark Mode", value=(st.session_state.theme == "Dark")) else "Light"
        st.session_state.language = st.selectbox("Language / மொழி", ["English", "தமிழ்"])
        T = TEXT[st.session_state.language]

        st.markdown("---")
        nav_options = [T["home"], T["shops"], T["wall_detect"], T["ai_art"], T["wedding"], T["reviews"], T["vip"], T["profile"], T["help"]]
        if st.session_state.role == "admin":
            nav_options.insert(0, T["admin"])

        selected_nav = st.radio("Navigation", nav_options)

        st.markdown("---")
        st.markdown(f"🔔 **Notifications ({len(notifs)})**")
        for n in notifs[:3]:
            st.caption(f"• {n['message']}")

        if st.button("Logout 🚪"):
            st.session_state.logged_in = False
            st.session_state.otp_sent = False
            st.session_state.page = "get_started"
            st.rerun()

    # ---------------- ADMIN DASHBOARD ----------------
    if selected_nav == T["admin"]:
        st.title("🛠️ Admin Dashboard & My Account")
        sub_valid = False
        if st.session_state.admin_sub_expiry:
            expiry_dt = datetime.strptime(st.session_state.admin_sub_expiry, "%Y-%m-%d %H:%M:%S")
            if expiry_dt > datetime.now():
                sub_valid = True

        if not sub_valid:
            st.warning("⚠️ Admin Subscription Required to unlock the dashboard!")
            plan = st.radio("Admin Plan", ["Monthly - ₹299 (30 Days)", "Yearly - ₹2499 (365 Days)"])
            amount = 299 if "Monthly" in plan else 2499
            days = 30 if "Monthly" in plan else 365
            st.image(generate_upi_qr(amount, "Pixora Admin Subscription"), width=220, caption=f"Scan UPI QR to pay ₹{amount}")
            if st.button("I Have Paid — Activate Admin Subscription ✅", type="primary"):
                res = requests.post(f"{API_URL}/admin/activate-subscription", json={"mobile": st.session_state.user_mobile, "days": days})
                if res.status_code == 200:
                    st.session_state.admin_sub_expiry = res.json()["expiry"]
                    st.success("Subscription Activated in Database!")
                    st.rerun()
        else:
            st.success(f"✅ Active Subscription until: **{st.session_state.admin_sub_expiry}**")
            tab1, tab2, tab3, tab4 = st.tabs([
                "➕ Add / Edit Products",
                "📦 Manage Orders",
                "📢 Broadcast Notification",
                "👤 My Account"
            ])

            # --- TAB 1: ADD / EDIT PRICE / DELETE PRODUCTS ---
            with tab1:
                st.subheader("➕ Add New Frame / Gift")
                with st.form("add_prod_form"):
                    p_name = st.text_input("Product Name (e.g., Golden Frame 12x18)")
                    c_a, c_b = st.columns(2)
                    p_cat = c_a.selectbox("Category", CATEGORIES)
                    p_price = c_b.number_input("Price (₹)", min_value=1, value=599)
                    c_c, c_d = st.columns(2)
                    p_shop = c_c.selectbox("Shop", list(SHOPS.keys()))
                    p_wall = c_d.selectbox("Best Wall Color", ["Any", "Cream / White", "Dark / Grey", "Pastel / Yellow", "White / Blue"])
                    if st.form_submit_button("Add Product ✅", type="primary"):
                        if p_name:
                            res = requests.post(f"{API_URL}/products", json={
                                "name": p_name, "category": p_cat, "price": int(p_price),
                                "shop": p_shop, "wall_color": p_wall
                            })
                            if res.status_code == 200:
                                st.success(res.json()["message"])
                                st.rerun()
                        else:
                            st.warning("Product name enter pannunga!")

                st.markdown("---")
                st.subheader("✏️ Edit Price / Delete Existing Products")
                if not PRODUCTS:
                    st.info("No products found in database.")
                else:
                    for p in PRODUCTS:
                        with st.expander(f"{p['name']} — ₹{p['price']} ({p['category']} | {p['shop']})"):
                            ec1, ec2, ec3 = st.columns([2, 1, 1])
                            new_price = ec1.number_input(
                                "New Price (₹)", min_value=1, value=int(p["price"]), key=f"np_{p['id']}"
                            )
                            if ec2.button("Update Price 💾", key=f"upd_{p['id']}"):
                                res = requests.put(f"{API_URL}/products/{p['id']}", json={"price": int(new_price)})
                                if res.status_code == 200:
                                    st.success(f"Price updated to ₹{new_price}!")
                                    st.rerun()
                            if ec3.button("Delete 🗑️", key=f"del_{p['id']}"):
                                requests.delete(f"{API_URL}/products/{p['id']}")
                                st.success("Product deleted!")
                                st.rerun()

            # --- TAB 2: MANAGE ALL ORDERS (STATUS UPDATE) ---
            with tab2:
                st.subheader("📦 Customer Orders")
                try:
                    all_orders = requests.get(f"{API_URL}/admin/orders").json()
                except:
                    all_orders = []

                if not all_orders:
                    st.info("No customer orders yet.")
                else:
                    status_options = ["Pending", "Confirmed (SMS Sent)", "Packed", "Shipped", "Delivered", "Cancelled"]
                    for o in all_orders:
                        with st.expander(f"Order #{o['id']} — {o['item']} (₹{o['price']}) | +91 {o['mobile']} | Status: {o['status']}"):
                            st.write(f"🏪 **Shop:** {o['shop']} | 🕒 **Ordered At:** {o['time']}")
                            current_idx = status_options.index(o["status"]) if o["status"] in status_options else 0
                            new_status = st.selectbox(
                                "Select New Status",
                                status_options,
                                index=current_idx,
                                key=f"stat_{o['id']}"
                            )
                            if st.button("Update Order Status ✅", key=f"btn_stat_{o['id']}"):
                                res = requests.put(f"{API_URL}/admin/orders/{o['id']}", json={"status": new_status})
                                if res.status_code == 200:
                                    st.success(f"Order #{o['id']} updated to **{new_status}**!")
                                    st.rerun()

            # --- TAB 3: BROADCAST NOTIFICATION ---
            with tab3:
                st.subheader("📢 Send Update Notification to Users")
                new_notif = st.text_input("Notification Message")
                if st.button("Broadcast Notification"):
                    if new_notif:
                        requests.post(f"{API_URL}/notifications", json={"message": new_notif})
                        st.success("Notification broadcasted to all users!")
                        st.rerun()

            # --- TAB 4: ADMIN ACCOUNT ---
            with tab4:
                st.subheader("👤 Admin My Account")
                st.write(f"**Registered Mobile:** +91 {st.session_state.user_mobile}")
                st.write("**Role:** Verified Store Admin")

    # ---------------- HOME PAGE ----------------
    elif selected_nav == T["home"]:
        st.title(f"✨ {T['home']} — Explore Pixora")
        s_col1, s_col2 = st.columns([2, 1])
        with s_col1:
            search_query = st.text_input("🔍 Search frames, gifts, resin art, shops...", "")
        with s_col2:
            photo_search = st.file_uploader("📷 Photo Search", type=["jpg", "png", "jpeg"], label_visibility="collapsed")
            if photo_search:
                st.info("Showing visually similar products for your uploaded photo!")

        st.subheader("📂 Categories")
        cols = st.columns(6)
        for idx, cat in enumerate(CATEGORIES):
            if cols[idx % 6].button(cat, use_container_width=True):
                st.session_state.selected_category = cat

        st.markdown(f"### Showing: **{st.session_state.selected_category}**")
        filtered = [p for p in PRODUCTS if p["category"] == st.session_state.selected_category]
        if search_query:
            filtered = [p for p in PRODUCTS if search_query.lower() in p["name"].lower() or search_query.lower() in p["category"].lower()]
        if not filtered:
            filtered = PRODUCTS

        grid = st.columns(3)
        for i, item in enumerate(filtered):
            with grid[i % 3]:
                st.markdown(f"""
                <div class="pixora-card">
                    <span class="badge">{item['category']}</span>
                    <h4>{item['name']}</h4>
                    <p>🏪 {item['shop']} | 🧱 Best for: {item['wall_color']}</p>
                    <h3>₹{item['price']}</h3>
                </div>
                """, unsafe_allow_html=True)
                b1, b2 = st.columns(2)
                if b1.button("Order Now 🛒", key=f"ord_{item['id']}"):
                    res = requests.post(f"{API_URL}/orders", json={
                        "mobile": st.session_state.user_mobile,
                        "item_name": item["name"],
                        "price": item["price"],
                        "shop": item["shop"]
                    })
                    if res.status_code == 200:
                        st.session_state.recent_watch.append(item["name"])
                        st.success(res.json()["message"])
                if b2.button("Share 🔗", key=f"shr_{item['id']}"):
                    st.toast(f"Share link copied for {item['name']}!")

        if st.session_state.recent_watch:
            st.markdown("---")
            st.subheader("🕒 Recent Watch")
            st.write(" • ".join(list(dict.fromkeys(st.session_state.recent_watch[-5:]))))

    # ---------------- SHOPS ----------------
    elif selected_nav == T["shops"]:
        st.title("🏪 Explore Partner Shops")
        shop_name = st.selectbox("Choose a Shop", list(SHOPS.keys()))
        info = SHOPS[shop_name]
        st.markdown(f"""
        <div class="pixora-card">
            <h2>{shop_name} ⭐ {info['rating']}/5</h2>
            <p><b>About:</b> {info['about']}</p>
            <p><b>Owner:</b> {info['owner']}</p>
            <p><b>Phone:</b> {info['phone']}</p>
            <p><b>Address:</b> {info['address']}</p>
            <p><b>Hours:</b> {info['hours']}</p>
        </div>
        """, unsafe_allow_html=True)
        for p in PRODUCTS:
            if p["shop"] == shop_name:
                st.write(f"• **{p['name']}** — ₹{p['price']} ({p['category']})")

    # ---------------- WALL FRAME MATCHER ----------------
    elif selected_nav == T["wall_detect"]:
        st.title("🧱 AI Wall Frame Detector & Matcher")
        wall_img = st.file_uploader("Upload Wall Photo", type=["jpg", "png", "jpeg"])
        if wall_img:
            img = Image.open(wall_img).convert("RGB")
            avg = img.resize((1, 1)).getpixel((0, 0))
            brightness = (avg[0] + avg[1] + avg[2]) / 3
            st.image(img, caption="Your Wall Preview", width=400)
            if brightness > 160:
                st.success("Detected **Light / Cream Wall** → Best Match: **Royal Gold Teak** or **Minimalist Black Matte Frame**")
            elif brightness > 90:
                st.success("Detected **Neutral / Pastel Wall** → Best Match: **Wooden Walnut** or **White Minimal Frame**")
            else:
                st.success("Detected **Dark / Grey Wall** → Best Match: **LED Infinity Couple Frame** or **Golden Border Frame**")

    # ---------------- AI PENCIL ART & COLLAGE ----------------
    elif selected_nav == T["ai_art"]:
        st.title("🎨 AI Pencil Art & Photo Collage Maker")
        tab1, tab2 = st.tabs(["✏️ AI Pencil Sketch", "🖼️ Photo Collage"])
        with tab1:
            up = st.file_uploader("Upload photo for Pencil Art", type=["jpg", "png", "jpeg"])
            if up:
                img = Image.open(up).convert("L")
                inv = ImageOps.invert(img)
                blur = inv.filter(ImageFilter.GaussianBlur(10))
                sketch = ImageEnhance.Contrast(Image.blend(img, ImageOps.invert(blur), 0.5)).enhance(2.0)
                c1, c2 = st.columns(2)
                c1.image(up, caption="Original")
                c2.image(sketch, caption="AI Pencil Art Preview")
        with tab2:
            files = st.file_uploader("Upload 2 Photos for Collage", type=["jpg", "png", "jpeg"], accept_multiple_files=True)
            if files and len(files) >= 2:
                img1 = Image.open(files[0]).resize((400, 400))
                img2 = Image.open(files[1]).resize((400, 400))
                collage = Image.new("RGB", (820, 420), (255, 255, 255))
                collage.paste(img1, (10, 10))
                collage.paste(img2, (410, 10))
                st.image(collage, caption="Generated Photo Collage")

    # ---------------- WEDDING PRE-BOOKING ----------------
    elif selected_nav == T["wedding"]:
        st.title("💍 Wedding Photoshoot Pre-Booking")
        with st.form("wedding_form"):
            name = st.text_input("Couple Name")
            date = st.date_input("Wedding Date")
            pkg = st.selectbox("Package", ["Basic Candid (₹25,000)", "Premium Full Event + Drone (₹55,000)", "Royal Luxury + Pre-Wedding (₹95,000)"])
            city = st.text_input("Venue / City")
            if st.form_submit_button("Pre-Book Slot 🎉"):
                st.success(f"Pre-booking received for **{name}** on **{date}** ({pkg}). Confirmation sent to +91 {st.session_state.user_mobile}!")

    # ---------------- RATINGS & REVIEWS (WITH PHOTO / VIDEO) ----------------
    elif selected_nav == T["reviews"]:
        st.title("⭐ Shop Ratings & Customer Reviews")
        with st.form("rev_form"):
            r_shop = st.selectbox("Select Shop", list(SHOPS.keys()))
            stars = st.slider("Rating Stars", 1, 5, 5)
            comment = st.text_area("Write your review")
            media = st.file_uploader("Upload Review Photo or Video", type=["jpg", "jpeg", "png", "mp4"])
            if st.form_submit_button("Submit Review ✅", type="primary"):
                data = {
                    "shop": r_shop,
                    "mobile": st.session_state.user_mobile,
                    "stars": stars,
                    "comment": comment
                }
                files = None
                if media is not None:
                    files = {"media": (media.name, media.getvalue(), media.type)}

                res = requests.post(f"{API_URL}/reviews", data=data, files=files)
                if res.status_code == 200:
                    st.success("Thank you! Your review & media have been saved.")
                    st.rerun()
                else:
                    st.error("Failed to submit review.")

        st.markdown("---")
        revs = requests.get(f"{API_URL}/reviews").json()
        for rev in revs:
            st.markdown(f"""
            <div class="pixora-card">
                <b>{rev['shop']}</b> — {'⭐' * rev['stars']} ({rev['date']})<br>
                <i>"{rev['comment']}"</i> — User {rev['user']}
            </div>
            """, unsafe_allow_html=True)
            if rev.get("media_path"):
                media_url = f"{API_URL}{rev['media_path']}"
                if rev["media_path"].lower().endswith((".mp4", ".mov", ".webm")):
                    st.video(media_url)
                else:
                    st.image(media_url, width=300)

    # ---------------- VIP SUBSCRIPTION ----------------
    elif selected_nav == T["vip"]:
        st.title("👑 Pixora VIP Subscription")
        if st.session_state.vip_status:
            st.success("🎉 You are an active **Pixora VIP Member**! Enjoy 15% extra off & free delivery.")
        else:
            st.write("Unlock free delivery, priority AI Pencil Art, and exclusive festival combos for just **₹199/month**.")
            st.image(generate_upi_qr(199, "Pixora VIP User"), width=220, caption="Scan & Pay ₹199 to Admin UPI")
            if st.button("Confirm Payment Sent ✅", type="primary"):
                requests.post(f"{API_URL}/user/activate-vip/{st.session_state.user_mobile}")
                st.session_state.vip_status = True
                st.rerun()

    # ---------------- PROFILE & MY ORDERS ----------------
    elif selected_nav == T["profile"]:
        st.title("👤 Profile & My Orders")
        st.write(f"**Mobile:** +91 {st.session_state.user_mobile}")
        st.write(f"**VIP Status:** {'Active 👑' if st.session_state.vip_status else 'Standard'}")
        st.subheader("📦 My Orders (Live from DB)")
        orders = requests.get(f"{API_URL}/orders/{st.session_state.user_mobile}").json()
        if not orders:
            st.info("No orders placed yet.")
        else:
            for o in orders:
                st.markdown(f"""
                <div class="pixora-card">
                    <b>{o['item']}</b> — ₹{o['price']}<br>
                    🏪 {o['shop']} | Status: <b>{o['status']}</b> | {o['time']}
                </div>
                """, unsafe_allow_html=True)

    # ---------------- HELP CENTER ----------------
    elif selected_nav == T["help"]:
        st.title("❓ Help Center")
        st.write("📞 **Support Phone:** +91 98765 00000")
        st.write("📧 **Email:** support@pixoraapp.in")
        st.text_area("Send us a quick message")
        if st.button("Submit Query"):
            st.success("Our support team will reach out shortly!")