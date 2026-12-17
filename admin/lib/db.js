/* ------------------------------------------------------------------ */
/*  Decantbechi admin — order store                                     */
/*  Uses Vercel Postgres when POSTGRES_URL is set (production, once     */
/*  the Postgres storage add-on is attached in the Vercel dashboard).   */
/*  Falls back to a local JSON file so the panel also runs in dev/      */
/*  preview with zero setup.                                            */
/* ------------------------------------------------------------------ */
import fs from 'fs';
import path from 'path';

const HAS_PG = !!process.env.POSTGRES_URL;
const DATA_FILE = path.join(process.cwd(), 'data', 'orders.json');

function newId() {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `DB-${stamp}-${rand}`;
}

/* ---------- file-backed store (local dev / no Postgres attached) ---------- */
function readFile() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return [];
  }
}
function writeFile(rows) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(rows, null, 2));
}

const fileStore = {
  async list() {
    return readFile().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
  async get(id) {
    return readFile().find((o) => o.id === id) || null;
  },
  async create(order) {
    const rows = readFile();
    rows.push(order);
    writeFile(rows);
    return order;
  },
  async update(id, patch) {
    const rows = readFile();
    const i = rows.findIndex((o) => o.id === id);
    if (i === -1) return null;
    rows[i] = { ...rows[i], ...patch, updatedAt: new Date().toISOString() };
    writeFile(rows);
    return rows[i];
  },
  async remove(id) {
    const rows = readFile();
    const next = rows.filter((o) => o.id !== id);
    writeFile(next);
    return next.length !== rows.length;
  },
};

/* ---------- Postgres-backed store (production) ---------- */
let pgReady = null;
async function pgInit() {
  if (pgReady) return pgReady;
  const { sql } = await import('@vercel/postgres');
  pgReady = sql`
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      payload JSONB NOT NULL
    )
  `.then(() => sql);
  return pgReady;
}
function rowToOrder(row) {
  return { ...row.payload, id: row.id, status: row.status, createdAt: row.created_at, updatedAt: row.updated_at };
}
const pgStore = {
  async list() {
    const sql = await pgInit();
    const { rows } = await sql`SELECT * FROM orders ORDER BY created_at DESC LIMIT 1000`;
    return rows.map(rowToOrder);
  },
  async get(id) {
    const sql = await pgInit();
    const { rows } = await sql`SELECT * FROM orders WHERE id = ${id}`;
    return rows[0] ? rowToOrder(rows[0]) : null;
  },
  async create(order) {
    const sql = await pgInit();
    const { id, status, createdAt, ...rest } = order;
    await sql`INSERT INTO orders (id, status, created_at, updated_at, payload) VALUES (${id}, ${status}, ${createdAt}, ${createdAt}, ${JSON.stringify(rest)}::jsonb)`;
    return order;
  },
  async update(id, patch) {
    const sql = await pgInit();
    const existing = await this.get(id);
    if (!existing) return null;
    const merged = { ...existing, ...patch };
    const { status, createdAt, updatedAt, ...rest } = merged;
    const now = new Date().toISOString();
    await sql`UPDATE orders SET status = ${status}, updated_at = ${now}, payload = ${JSON.stringify(rest)}::jsonb WHERE id = ${id}`;
    return { ...merged, updatedAt: now };
  },
  async remove(id) {
    const sql = await pgInit();
    const r = await sql`DELETE FROM orders WHERE id = ${id}`;
    return r.rowCount > 0;
  },
};

const store = HAS_PG ? pgStore : fileStore;

export const backend = HAS_PG ? 'postgres' : 'file';

export async function listOrders() {
  return store.list();
}
export async function getOrder(id) {
  return store.get(id);
}
export async function createOrder(input) {
  const order = {
    id: newId(),
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    notes: '',
    ...input,
  };
  return store.create(order);
}
export async function updateOrder(id, patch) {
  return store.update(id, patch);
}
export async function removeOrder(id) {
  return store.remove(id);
}
export async function computeStats() {
  const orders = await listOrders();
  const byStatus = {};
  let revenue = 0;
  let todayRevenue = 0;
  let todayCount = 0;
  const todayKey = new Date().toISOString().slice(0, 10);
  for (const o of orders) {
    byStatus[o.status] = (byStatus[o.status] || 0) + 1;
    if (o.status !== 'cancelled') revenue += o.total || 0;
    if ((o.createdAt || '').slice(0, 10) === todayKey) {
      todayCount += 1;
      if (o.status !== 'cancelled') todayRevenue += o.total || 0;
    }
  }
  return { total: orders.length, revenue, byStatus, todayCount, todayRevenue };
}
