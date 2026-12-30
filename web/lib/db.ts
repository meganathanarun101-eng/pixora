import { Pool } from "@neondatabase/serverless";

type PixoraGlobal = typeof globalThis & {
  pixoraPool?: Pool;
  pixoraSchema?: Promise<void>;
};

const runtime = globalThis as PixoraGlobal;

function getPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }
  runtime.pixoraPool ??= new Pool({ connectionString, max: 1 });
  return runtime.pixoraPool;
}

async function initializeSchema() {
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      mobile TEXT PRIMARY KEY,
      role TEXT NOT NULL DEFAULT 'user',
      otp TEXT,
      otp_expires_at TIMESTAMPTZ,
      vip_active BOOLEAN NOT NULL DEFAULT FALSE,
      admin_sub_expiry TIMESTAMPTZ
    );
    CREATE TABLE IF NOT EXISTS products (
      id BIGSERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price INTEGER NOT NULL CHECK (price > 0),
      shop TEXT NOT NULL,
      wall_color TEXT NOT NULL DEFAULT 'Any'
    );
    CREATE TABLE IF NOT EXISTS orders (
      id BIGSERIAL PRIMARY KEY,
      mobile TEXT NOT NULL,
      item_name TEXT NOT NULL,
      price INTEGER NOT NULL,
      shop TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS reviews (
      id BIGSERIAL PRIMARY KEY,
      shop TEXT NOT NULL,
      mobile TEXT NOT NULL,
      stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
      comment TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      media_url TEXT
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id BIGSERIAL PRIMARY KEY,
      message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const count = await pool.query("SELECT COUNT(*)::int AS count FROM products");
  if (count.rows[0].count === 0) {
    await pool.query(
      `INSERT INTO products (name, category, price, shop, wall_color) VALUES
        ('Royal Gold Teak Frame (12x18)', 'Frames', 899, 'A1 Frame Studio', 'Cream / White'),
        ('LED Infinity Couple Frame', 'Frames', 1299, 'A1 Frame Studio', 'Dark / Grey'),
        ('Minimalist Black Matte Frame', 'Frames', 599, 'A1 Frame Studio', 'Pastel / Yellow'),
        ('Ocean Wave Resin Wall Clock', 'Resin Arts', 1850, 'Royal Resin Arts', 'White / Blue'),
        ('Customised Name Keychain Set', 'Customised Gifts', 349, 'Royal Resin Arts', 'Any'),
        ('AI Pencil Sketch Portrait A3', 'AI Pencil Art', 750, 'Pixel Magic Gifts', 'Any'),
        ('Ferrero Rocher Love Bouquet', 'Chocolates', 1199, 'Pixel Magic Gifts', 'Any'),
        ('Best Friends Memory Mug', 'Friends', 299, 'Pixel Magic Gifts', 'Any'),
        ('Anniversary Couple Combo Box', 'Anniversary', 1999, 'A1 Frame Studio', 'Any'),
        ('Kids Superhero Photo Frame', 'Kids', 649, 'Pixel Magic Gifts', 'Any'),
        ('Birthday Neon Photo Lamp', 'Birthday', 999, 'Royal Resin Arts', 'Any')`,
    );
  }
}

export async function query<T extends Record<string, unknown> = Record<string, unknown>>(
  text: string,
  values: unknown[] = [],
) {
  runtime.pixoraSchema ??= initializeSchema();
  await runtime.pixoraSchema;
  return getPool().query<T>(text, values);
}
