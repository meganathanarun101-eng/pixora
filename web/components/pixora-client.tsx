"use client";

import Image from "next/image";
import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  shop: string;
  wall_color: string;
};
type User = {
  mobile: string;
  role: "user" | "admin";
  vip_active?: boolean;
  admin_sub_expiry?: string | null;
};
type Review = {
  id: number;
  shop: string;
  user: string;
  stars: number;
  comment: string;
  date: string;
  media_url?: string | null;
};
type Order = {
  id: number;
  mobile?: string;
  item: string;
  price: number;
  shop: string;
  status: string;
  time: string;
};
type Notice = { message: string; time?: string };
type View = "home" | "shops" | "wall" | "art" | "wedding" | "reviews" | "vip" | "profile" | "admin" | "help";

const categories = [
  "All",
  "Frames",
  "Customised Gifts",
  "Resin Arts",
  "AI Pencil Art",
  "Anniversary",
  "Birthday",
  "Love",
  "Kids",
  "Friends",
  "Chocolates",
  "Couples Combo",
];

const demoProducts: Product[] = [
  { id: 1, name: "Royal Gold Teak Frame (12x18)", category: "Frames", price: 899, shop: "A1 Frame Studio", wall_color: "Cream / White" },
  { id: 2, name: "LED Infinity Couple Frame", category: "Frames", price: 1299, shop: "A1 Frame Studio", wall_color: "Dark / Grey" },
  { id: 3, name: "Minimalist Black Matte Frame", category: "Frames", price: 599, shop: "A1 Frame Studio", wall_color: "Pastel / Yellow" },
  { id: 4, name: "Ocean Wave Resin Wall Clock", category: "Resin Arts", price: 1850, shop: "Royal Resin Arts", wall_color: "White / Blue" },
  { id: 5, name: "Customised Name Keychain Set", category: "Customised Gifts", price: 349, shop: "Royal Resin Arts", wall_color: "Any" },
  { id: 6, name: "AI Pencil Sketch Portrait A3", category: "AI Pencil Art", price: 750, shop: "Pixel Magic Gifts", wall_color: "Any" },
  { id: 7, name: "Ferrero Rocher Love Bouquet", category: "Chocolates", price: 1199, shop: "Pixel Magic Gifts", wall_color: "Any" },
  { id: 8, name: "Best Friends Memory Mug", category: "Friends", price: 299, shop: "Pixel Magic Gifts", wall_color: "Any" },
  { id: 9, name: "Anniversary Couple Combo Box", category: "Anniversary", price: 1999, shop: "A1 Frame Studio", wall_color: "Any" },
  { id: 10, name: "Kids Superhero Photo Frame", category: "Kids", price: 649, shop: "Pixel Magic Gifts", wall_color: "Any" },
  { id: 11, name: "Birthday Neon Photo Lamp", category: "Birthday", price: 999, shop: "Royal Resin Arts", wall_color: "Any" },
];

const shops = [
  {
    name: "A1 Frame Studio",
    owner: "Karthik R",
    phone: "+91 98765 43210",
    address: "12, Gandhi Road, Edappadi, Tamil Nadu - 637101",
    hours: "9:30 AM – 9:00 PM",
    rating: "4.8",
    about: "Teak wood frames, LED frames, and wall collage setups.",
    icon: "🖼️",
  },
  {
    name: "Royal Resin Arts",
    owner: "Divya S",
    phone: "+91 91234 56789",
    address: "45, Main Bazaar, Salem, Tamil Nadu - 636001",
    hours: "10:00 AM – 8:30 PM",
    rating: "4.6",
    about: "Handcrafted resin clocks, keychains, wedding keepsakes, and name plates.",
    icon: "🪷",
  },
  {
    name: "Pixel Magic Gifts",
    owner: "Suresh M",
    phone: "+91 90001 22334",
    address: "8, Temple Street, Erode, Tamil Nadu - 638001",
    hours: "9:00 AM – 9:30 PM",
    rating: "4.7",
    about: "Custom mugs, chocolate bouquets, gift hampers, and portrait sketches.",
    icon: "🎁",
  },
];

const icons: Record<View, string> = {
  home: "⌂",
  shops: "⌖",
  wall: "▧",
  art: "✎",
  wedding: "♡",
  reviews: "☆",
  vip: "♛",
  profile: "◉",
  admin: "⚙",
  help: "?",
};

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { ...(init?.headers ?? {}) } });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = typeof result.detail === "string" ? result.detail : "Request failed.";
    throw new Error(detail);
  }
  return result as T;
}

function money(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function ProductTile({ product, onOrder, signedIn }: {
  product: Product;
  onOrder: (product: Product) => void;
  signedIn: boolean;
}) {
  const productIcon = product.category.includes("Resin")
    ? "🪷"
    : product.category.includes("Chocolate")
      ? "🍫"
      : product.category.includes("Art")
        ? "✏️"
        : "🖼️";
  return (
    <article className="product-card">
      <div className="product-art" aria-hidden="true">{productIcon}</div>
      <div className="product-info">
        <span className="badge">{product.category}</span>
        <h3>{product.name}</h3>
        <p className="muted small">{product.shop} · Best for {product.wall_color}</p>
        <div className="price-row">
          <span className="price">{money(product.price)}</span>
          <button className="button-secondary" onClick={() => onOrder(product)} disabled={!signedIn}>
            {signedIn ? "Order" : "Sign in to order"}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function PixoraClient({ demoMode }: { demoMode: boolean }) {
  const [view, setView] = useState<View>("home");
  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>(demoMode ? demoProducts : []);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(!demoMode);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginRole, setLoginRole] = useState<"user" | "admin">("user");
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [artUrl, setArtUrl] = useState("");
  const [collageUrls, setCollageUrls] = useState<string[]>([]);
  const [wallResult, setWallResult] = useState("");
  const [newProduct, setNewProduct] = useState({ name: "", category: "Frames", price: "599", shop: shops[0].name });

  const filteredProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === "All" || product.category === category;
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || `${product.name} ${product.category} ${product.shop}`.toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  }), [category, products, search]);

  async function loadProducts() {
    if (demoMode) {
      setProducts(demoProducts);
      return;
    }
    setProducts(await api<Product[]>("/api/products"));
  }

  async function loadReviews() {
    if (demoMode) return;
    setReviews(await api<Review[]>("/api/reviews"));
  }

  async function loadOrders() {
    if (!user) return;
    if (demoMode) return;
    setOrders(await api<Order[]>(`/api/orders/${user.mobile}`));
  }

  async function loadAdminOrders() {
    if (demoMode) return;
    setAdminOrders(await api<Order[]>("/api/admin/orders"));
  }

  useEffect(() => {
    if (demoMode) return;
    let active = true;
    Promise.all([
      api<{ user: User | null }>("/api/auth/me"),
      api<Product[]>("/api/products"),
      api<Notice[]>("/api/notifications"),
    ])
      .then(([session, items, notices]) => {
        if (!active) return;
        setUser(session.user);
        setProducts(items);
        setNotifications(notices);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load Pixora.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [demoMode]);

  function navigate(nextView: View) {
    setView(nextView);
    setError("");
    if (nextView === "reviews") {
      loadReviews().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load reviews."));
    }
    if (nextView === "profile" && user) {
      loadOrders().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load orders."));
    }
    if (nextView === "admin" && user?.role === "admin") {
      loadAdminOrders().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load orders."));
    }
  }

  async function sendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    if (demoMode) {
      if (!/^\d{10}$/.test(mobile)) {
        setError("Enter a valid 10-digit mobile number.");
      } else {
        setLoginRole("user");
        setOtpSent(true);
        setNotice("Preview demo OTP: 1234 (no SMS is sent).");
      }
      setBusy(false);
      return;
    }
    try {
      const result = await api<{ demo_otp?: string; sms_sent: boolean; message: string }>("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, role: loginRole }),
      });
      setOtpSent(true);
      setNotice(result.demo_otp ? `Demo OTP: ${result.demo_otp}` : "OTP request sent. Check your messages.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send OTP.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    if (demoMode) {
      if (otp !== "1234") {
        setError("For this Preview demo, enter 1234.");
        setBusy(false);
        return;
      }
      setUser({ mobile, role: "user", vip_active: false });
      setLoginOpen(false);
      setOtpSent(false);
      setOtp("");
      setNotice("Preview demo sign-in complete. No SMS or production account was used.");
      setBusy(false);
      return;
    }
    try {
      const result = await api<User>("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, otp }),
      });
      setUser(result);
      setLoginOpen(false);
      setOtpSent(false);
      setOtp("");
      setNotice("You are signed in.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "OTP verification failed.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (demoMode) {
      setUser(null);
      setView("home");
      setOrders([]);
      setNotice("Signed out of Preview demo.");
      return;
    }
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
    setView("home");
    setNotice("Signed out.");
  }

  async function orderProduct(product: Product) {
    if (!user) {
      setLoginOpen(true);
      return;
    }
    setError("");
    if (demoMode) {
      const newOrder: Order = {
        id: Date.now(),
        item: product.name,
        price: product.price,
        shop: product.shop,
        status: "Preview demo order",
        time: new Date().toLocaleString(),
      };
      setOrders((current) => [newOrder, ...current]);
      setNotice("Preview demo order added locally. No real order or SMS was created.");
      return;
    }
    try {
      const result = await api<{ message: string }>("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: product.id }),
      });
      setNotice(result.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Order could not be placed.");
    }
  }

  async function analyzeWall(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.drawImage(image, 0, 0, 1, 1);
      const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
      const brightness = (red + green + blue) / 3;
      setWallResult(brightness > 160
        ? "Light wall detected — try a Royal Gold Teak or minimalist dark frame."
        : brightness > 90
          ? "Neutral wall detected — try a walnut wood or white minimal frame."
          : "Dark wall detected — try an LED Infinity or golden-border frame.");
      URL.revokeObjectURL(image.src);
    };
    image.src = URL.createObjectURL(file);
  }

  function chooseArt(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) setArtUrl(URL.createObjectURL(file));
  }

  function chooseCollage(event: ChangeEvent<HTMLInputElement>) {
    const urls = Array.from(event.target.files ?? []).slice(0, 2).map((file) => URL.createObjectURL(file));
    setCollageUrls(urls);
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      setLoginOpen(true);
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    if (demoMode) {
      const stars = Number(data.get("stars"));
      setReviews((current) => [{
        id: Date.now(),
        shop: String(data.get("shop") ?? ""),
        user: user.mobile,
        stars,
        comment: String(data.get("comment") ?? ""),
        date: new Date().toISOString().slice(0, 10),
      }, ...current]);
      setNotice("Preview demo review added locally; it was not published.");
      form.reset();
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api<{ message: string }>("/api/reviews", { method: "POST", body: data });
      setNotice(result.message);
      form.reset();
      await loadReviews();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Review could not be submitted.");
    } finally {
      setBusy(false);
    }
  }

  async function addProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      await api("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newProduct, price: Number(newProduct.price), wall_color: "Any" }),
      });
      setNewProduct({ name: "", category: "Frames", price: "599", shop: shops[0].name });
      await loadProducts();
      setNotice("Product added.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Product could not be added.");
    }
  }

  async function deleteProduct(id: number) {
    try {
      await api(`/api/products/${id}`, { method: "DELETE" });
      await loadProducts();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Product could not be deleted.");
    }
  }

  async function updateOrder(id: number, status: string) {
    try {
      await api(`/api/admin/orders/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      await loadAdminOrders();
      setNotice(`Order #${id} updated.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Order could not be updated.");
    }
  }

  async function broadcast(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const message = String(data.get("message") ?? "").trim();
    try {
      await api("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      setNotifications(await api<Notice[]>("/api/notifications"));
      setNotice("Notification published.");
      form.reset();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Notification could not be sent.");
    }
  }

  const nav: { id: View; label: string }[] = [
    { id: "home", label: "Discover" },
    { id: "shops", label: "Shops" },
    { id: "wall", label: "Wall match" },
    { id: "art", label: "Pencil art" },
    { id: "wedding", label: "Wedding" },
    { id: "reviews", label: "Reviews" },
    { id: "vip", label: "VIP" },
    { id: "profile", label: "My orders" },
    ...(user?.role === "admin" ? [{ id: "admin" as const, label: "Admin" }] : []),
    { id: "help", label: "Help" },
  ];

  return (
    <div className="shell">
      <header className="topbar">
        <a href="#" className="brand" onClick={(event) => { event.preventDefault(); setView("home"); }}>
          <span className="brand-mark" aria-hidden="true">P</span> Pixora
        </a>
        <div className="top-actions">
          {user ? (
            <>
              <span className="muted small">+91 {user.mobile}</span>
              <button className="button-quiet" onClick={logout}>Sign out</button>
            </>
          ) : (
            <button className="button-secondary" onClick={() => setLoginOpen(true)}>Sign in</button>
          )}
        </div>
      </header>

      <main className="page-wrap">
        {!user && view === "home" && (
          <section className="hero">
            <div>
              <div className="eyebrow">Thoughtful gifts, made local</div>
              <h1>Make a moment<br /><span className="gradient-text">feel like yours.</span></h1>
              <p className="lead">Discover custom photo frames, resin art, pencil portraits, and independent gift makers around Salem, Erode, and Edappadi.</p>
              <div className="row" style={{ marginTop: 24 }}>
                <button className="button" onClick={() => { setView("home"); document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" }); }}>Explore collection <span aria-hidden="true">↗</span></button>
                <button className="button-secondary" onClick={() => setView("shops")}>Meet local shops</button>
              </div>
            </div>
            <aside className="hero-card">
              <div className="eyebrow">A little more personal</div>
              <h2>One place for your next keepsake.</h2>
              <div className="feature-list">
                <div className="feature"><span className="feature-icon">🖼️</span><span>Frames and handmade gifts from nearby studios.</span></div>
                <div className="feature"><span className="feature-icon">✏️</span><span>Turn a favorite photo into a pencil-art preview.</span></div>
                <div className="feature"><span className="feature-icon">📦</span><span>Track your orders and share a review after delivery.</span></div>
              </div>
            </aside>
          </section>
        )}

        <nav className="toolbar" aria-label="Pixora sections">
          {nav.map((item) => (
            <button key={item.id} className={`nav-button ${view === item.id ? "active" : ""}`} onClick={() => navigate(item.id)}>
              <span aria-hidden="true">{icons[item.id]}</span> {item.label}
            </button>
          ))}
        </nav>

        {!loginOpen && error && <div className="notice error" role="alert">{error}</div>}
        {!loginOpen && notice && <div className="notice success" role="status" style={{ marginTop: 12 }}>{notice}</div>}
        {loading && <div className="empty" style={{ marginTop: 18 }}>Loading Pixora…</div>}

        {!loading && view === "home" && (
          <section id="collection">
            <div className="section-head">
              <div><div className="eyebrow">Made for moments</div><h2>Find something lovely</h2></div>
              <span className="muted">{products.length} curated finds</span>
            </div>
            <input className="search" aria-label="Search products" placeholder="Search frames, gifts, shops…" value={search} onChange={(event) => setSearch(event.target.value)} />
            <div className="toolbar">
              {categories.map((item) => <button key={item} className={`nav-button ${category === item ? "active" : ""}`} onClick={() => setCategory(item)}>{item}</button>)}
            </div>
            {filteredProducts.length ? (
              <div className="grid">{filteredProducts.map((product) => <ProductTile key={product.id} product={product} signedIn={Boolean(user)} onOrder={orderProduct} />)}</div>
            ) : <div className="empty">No products match that search yet.</div>}
          </section>
        )}

        {!loading && view === "shops" && (
          <section>
            <div className="section-head"><div><div className="eyebrow">Your neighborhood makers</div><h2>Meet our partner shops</h2></div></div>
            <div className="shop-grid">{shops.map((shop) => (
              <article className="shop-card" key={shop.name}>
                <div className="row"><span className="feature-icon">{shop.icon}</span><div><h2 style={{ margin: 0 }}>{shop.name}</h2><span className="muted">★ {shop.rating} customer rating</span></div></div>
                <p className="muted">{shop.about}</p>
                <div className="shop-meta"><span>Owner · {shop.owner}</span><span>Phone · {shop.phone}</span><span>{shop.address}</span><span>Open · {shop.hours}</span></div>
                <button className="button-secondary" style={{ marginTop: 18 }} onClick={() => { setView("home"); setSearch(shop.name); }}>View shop products</button>
              </article>
            ))}</div>
          </section>
        )}

        {!loading && view === "wall" && (
          <section className="two-col">
            <div className="panel"><div className="eyebrow">Room styling helper</div><h2>Find a frame for your wall</h2><p className="muted">Upload a wall photo. Pixora samples its overall brightness and suggests a frame style; this runs in your browser.</p>
              <label className="field">Wall photo<input type="file" accept="image/png,image/jpeg" onChange={analyzeWall} /></label>
              {wallResult && <div className="notice success" style={{ marginTop: 16 }}>{wallResult}</div>}
            </div>
            <div className="hero-card"><div className="feature-icon">🧱</div><h2>Match the mood</h2><p className="muted">Light walls pair well with contrast; deeper walls bring out warm wood and gold finishes.</p></div>
          </section>
        )}

        {!loading && view === "art" && (
          <section>
            <div className="section-head"><div><div className="eyebrow">Creative corner</div><h2>Photo art previews</h2></div></div>
            <div className="two-col">
              <div className="panel"><h2>Pencil-art preview</h2><p className="muted">Preview a grayscale version of a photo locally. Your image is not uploaded.</p>
                <label className="field">Choose a photo<input type="file" accept="image/png,image/jpeg" onChange={chooseArt} /></label>
                {artUrl && <Image className="review-media" src={artUrl} alt="Grayscale pencil-art preview of the uploaded photo" width={600} height={450} unoptimized style={{ filter: "grayscale(1) contrast(1.2)", objectFit: "contain" }} />}
              </div>
              <div className="panel"><h2>Two-photo collage preview</h2><p className="muted">Choose two photos to preview them side by side locally.</p>
                <label className="field">Choose two photos<input type="file" accept="image/png,image/jpeg" multiple onChange={chooseCollage} /></label>
                <div className="row" style={{ marginTop: 14 }}>{collageUrls.map((url, index) => <Image key={url} src={url} alt={`Collage photo ${index + 1}`} width={280} height={280} unoptimized style={{ width: "calc(50% - 6px)", height: "auto", aspectRatio: "1", objectFit: "cover", borderRadius: 12 }} />)}</div>
              </div>
            </div>
          </section>
        )}

        {!loading && view === "wedding" && (
          <section className="panel" style={{ maxWidth: 720 }}>
            <div className="eyebrow">Save the date</div><h2>Wedding photoshoot enquiry</h2><p className="muted">Send an enquiry to discuss your date and package. This demo stores no booking or payment.</p>
            <form className="form" onSubmit={(event) => { event.preventDefault(); setNotice("Enquiry noted. Please contact Pixora support to confirm availability."); }}>
              <label className="field">Couple name<input required name="couple" /></label>
              <label className="field">Event date<input required name="date" type="date" /></label>
              <label className="field">Package<select name="package"><option>Basic Candid · ₹25,000</option><option>Premium Full Event + Drone · ₹55,000</option><option>Royal Luxury + Pre-Wedding · ₹95,000</option></select></label>
              <label className="field">Venue or city<input required name="city" /></label>
              <button className="button" type="submit">Send enquiry</button>
            </form>
          </section>
        )}

        {!loading && view === "reviews" && (
          <section>
            <div className="section-head"><div><div className="eyebrow">Notes from the community</div><h2>Ratings & reviews</h2></div></div>
            {user ? (
              <form className="panel form" onSubmit={submitReview} style={{ maxWidth: 650 }}>
                <label className="field">Shop<select name="shop">{shops.map((shop) => <option key={shop.name}>{shop.name}</option>)}</select></label>
                <label className="field">Rating<select name="stars">{[5, 4, 3, 2, 1].map((stars) => <option key={stars} value={stars}>{stars} stars</option>)}</select></label>
                <label className="field">Your review<textarea name="comment" maxLength={2000} /></label>
                <label className="field">Photo or short video · up to 4 MB<input name="media" type="file" accept="image/jpeg,image/png,video/mp4" /></label>
                <button className="button" disabled={busy}>{busy ? "Submitting…" : "Submit review"}</button>
              </form>
            ) : <div className="notice">Sign in to leave a review. <button className="button-secondary" onClick={() => setLoginOpen(true)}>Sign in</button></div>}
            <div className="admin-list" style={{ marginTop: 20 }}>{reviews.map((review) => (
              <article className="review-card" key={review.id}><div className="row"><strong>{review.shop}</strong><span className="badge">{"★".repeat(review.stars)}</span><span className="muted small">{review.date}</span></div><p>{review.comment}</p><span className="muted small">Pixora customer · {review.user}</span>
                {review.media_url && (review.media_url.endsWith(".mp4") ? <video className="review-media" src={review.media_url} controls /> : <Image className="review-media" src={review.media_url} alt={`Customer photo review for ${review.shop}`} width={600} height={400} unoptimized />)}
              </article>
            ))}{reviews.length === 0 && <div className="empty">No reviews yet.</div>}</div>
          </section>
        )}

        {!loading && view === "vip" && (
          <section className="panel" style={{ maxWidth: 700 }}>
            <div className="eyebrow">Pixora membership</div><h2>VIP benefits</h2>
            <p className="lead">Enjoy priority support, member-only gift drops, and complimentary local delivery when available.</p>
            {user?.vip_active ? <div className="notice success">VIP is active on your account.</div> : <div className="notice">Payment and VIP activation are not connected in this Vercel build yet. Contact Pixora support before paying; do not treat this page as a payment confirmation.</div>}
          </section>
        )}

        {!loading && view === "profile" && (
          <section>
            <div className="section-head"><div><div className="eyebrow">Your Pixora account</div><h2>My orders</h2></div></div>
            {!user ? <div className="notice">Sign in to view your orders. <button className="button-secondary" onClick={() => setLoginOpen(true)}>Sign in</button></div> : orders.length ? <div className="admin-list">{orders.map((order) => <article className="order-card" key={order.id}><div className="row"><strong>{order.item}</strong><span className="badge">{order.status}</span></div><p className="muted">{order.shop} · {order.time}</p><span className="price">{money(order.price)}</span></article>)}</div> : <div className="empty">No orders yet. Browse the collection to find a gift.</div>}
          </section>
        )}

        {!loading && view === "admin" && (
          <section>
            {user?.role !== "admin" ? <div className="notice">Admin access requires a number listed in Vercel’s <code>ADMIN_MOBILES</code> setting.</div> : <>
              <div className="section-head"><div><div className="eyebrow">Shop management</div><h2>Admin dashboard</h2></div></div>
              <div className="two-col">
                <form className="panel form" onSubmit={addProduct}><h2>Add a product</h2>
                  <label className="field">Product name<input required value={newProduct.name} onChange={(event) => setNewProduct({ ...newProduct, name: event.target.value })} /></label>
                  <label className="field">Category<select value={newProduct.category} onChange={(event) => setNewProduct({ ...newProduct, category: event.target.value })}>{categories.filter((item) => item !== "All").map((item) => <option key={item}>{item}</option>)}</select></label>
                  <label className="field">Shop<select value={newProduct.shop} onChange={(event) => setNewProduct({ ...newProduct, shop: event.target.value })}>{shops.map((shop) => <option key={shop.name}>{shop.name}</option>)}</select></label>
                  <label className="field">Price (₹)<input required type="number" min="1" value={newProduct.price} onChange={(event) => setNewProduct({ ...newProduct, price: event.target.value })} /></label>
                  <button className="button" type="submit">Add product</button>
                </form>
                <form className="panel form" onSubmit={broadcast}><h2>Broadcast a notice</h2><label className="field">Message<textarea name="message" required maxLength={500} /></label><button className="button" type="submit">Publish notice</button><hr className="divider" /><strong>Recent notices</strong>{notifications.slice(0, 4).map((item, index) => <span className="muted small" key={`${item.message}-${index}`}>{item.message}</span>)}</form>
              </div>
              <div className="section-head"><div><h2>Products</h2></div></div>
              <div className="admin-list">{products.map((product) => <div className="admin-row" key={product.id}><span>{product.name}<br /><span className="muted small">{product.shop} · {product.category}</span></span><span>{money(product.price)}</span><span className="muted small hide-mobile">#{product.id}</span><button className="button-quiet" onClick={() => deleteProduct(product.id)}>Remove</button></div>)}</div>
              <div className="section-head"><div><h2>Orders</h2></div></div>
              <div className="admin-list">{adminOrders.map((order) => <div className="order-card" key={order.id}><div className="row"><strong>#{order.id} · {order.item}</strong><span className="muted">{order.mobile}</span><span>{money(order.price)}</span></div><p className="muted">{order.shop} · {order.time} · {order.status}</p><label className="field">Update status<select value={order.status} onChange={(event) => updateOrder(order.id, event.target.value)}>{["Pending", "Packed", "Shipped", "Delivered", "Cancelled", "Confirmed (SMS Sent)", "Confirmed (SMS Failed)", "Confirmed (Demo SMS)"].map((item) => <option key={item}>{item}</option>)}</select></label></div>)}</div>
            </>}
          </section>
        )}

        {!loading && view === "help" && (
          <section className="panel" style={{ maxWidth: 700 }}><div className="eyebrow">We’re here to help</div><h2>Pixora support</h2><p>For order or product questions, contact your selected partner shop directly.</p><div className="shop-meta"><span>Support phone · +91 98765 00000</span><span>Support email · support@pixoraapp.in</span></div><p className="hint small">Do not send OTPs, passwords, or payment credentials to support.</p></section>
        )}
      </main>
      <footer className="footer">Pixora · Thoughtful gifts from local makers</footer>

      {loginOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) { setLoginOpen(false); setError(""); } }}>
          <section className="modal" aria-labelledby="login-title">
            <div className="row" style={{ justifyContent: "space-between" }}><div><div className="eyebrow">Welcome to Pixora</div><h2 id="login-title">Sign in with OTP</h2></div><button className="button-quiet" onClick={() => setLoginOpen(false)} aria-label="Close sign in">×</button></div>
            {error && <div className="notice error" role="alert" style={{ marginTop: 14 }}>{error}</div>}
            {otpSent && notice && (
              <div className="notice success" role="status" style={{ marginTop: 14 }}>
                {demoMode ? <>Demo OTP: <strong>1234</strong> (no SMS is sent).</> : notice}
              </div>
            )}
            <form className="form" onSubmit={otpSent ? verifyOtp : sendOtp}>
              <label className="field">Account type<select value={loginRole} onChange={(event) => setLoginRole(event.target.value as "user" | "admin")}><option value="user">Customer</option><option value="admin">Shop admin</option></select></label>
              <label className="field">Mobile number<input inputMode="numeric" autoComplete="tel-national" maxLength={10} value={mobile} onChange={(event) => setMobile(event.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit number" required /></label>
              {otpSent && <label className="field">4-digit OTP<input inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 4))} required /></label>}
              <button className="button" type="submit" disabled={busy}>{busy ? "Please wait…" : otpSent ? "Verify and sign in" : "Send OTP"}</button>
            </form>
            <p className="hint small">The OTP expires after 5 minutes. Never share it with anyone.</p>
          </section>
        </div>
      )}
    </div>
  );
}
