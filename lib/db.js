// JSON document store on Neon Postgres (one row per user, account or league).
// Each row has a version number, so concurrent updates never overwrite each other (optimistic locking).
// Data created before the move to Postgres still lives in Vercel Blob: it is copied into Postgres the
// first time it is read ("lazy migration"), so every existing user keeps their account and portfolio.
import { neon } from '@neondatabase/serverless';
import { get as blobGet, del as blobDel } from '@vercel/blob';
import { createHash, randomUUID } from 'crypto';
import { STARTING_CASH } from './universe';

const sql = neon(process.env.DATABASE_URL);

let ready;
function ensureTable() {
  ready ||= sql`CREATE TABLE IF NOT EXISTS docs (
      key        text PRIMARY KEY,
      data       jsonb NOT NULL,
      version    integer NOT NULL DEFAULT 1,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )`.catch((e) => { ready = null; throw e; });
  return ready;
}

// ---------- legacy Blob store (read-only, for the one-time copy) ----------
async function readLegacyBlob(pathname) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  try {
    const res = await blobGet(pathname, { access: 'private', useCache: false, headers: { 'accept-encoding': 'identity' } });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    return JSON.parse(await new Response(res.stream).text());
  } catch {
    return null; // not found or Blob unavailable: treat as no legacy data
  }
}

async function readRow(key) {
  await ensureTable();
  const rows = await sql`SELECT data, version FROM docs WHERE key = ${key}`;
  if (rows.length) return { data: rows[0].data, version: rows[0].version };
  const legacy = await readLegacyBlob(key);
  if (!legacy) return null;
  await sql`INSERT INTO docs (key, data) VALUES (${key}, ${JSON.stringify(legacy)}::jsonb) ON CONFLICT (key) DO NOTHING`;
  const again = await sql`SELECT data, version FROM docs WHERE key = ${key}`;
  return again.length ? { data: again[0].data, version: again[0].version } : null;
}

const emailKey = (email) => `users/${createHash('sha256').update(email.toLowerCase().trim()).digest('hex')}.json`;
const accountKey = (uid) => `accounts/${uid}.json`;

export async function findUserByEmail(email) {
  return (await readRow(emailKey(email)))?.data || null;
}

export function newAccount(userId, name) {
  return {
    userId,
    name,
    createdAt: Date.now(),
    cash: { ...STARTING_CASH },
    startingCash: { ...STARTING_CASH },
    realized: { INR: 0, USD: 0 },
    holdings: {},
    orders: [],
    watchlist: ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'AAPL', 'NVDA', 'MSFT'],
    resets: 0,
    chargesPaid: { INR: 0, USD: 0 },
    leagues: [],
  };
}

// Creates a document only if it does not exist yet (here or in the legacy store). Returns false if it exists.
export async function createDoc(pathname, data) {
  if (await readRow(pathname)) return false;
  const rows = await sql`INSERT INTO docs (key, data) VALUES (${pathname}, ${JSON.stringify(data)}::jsonb)
                         ON CONFLICT (key) DO NOTHING RETURNING key`;
  return rows.length > 0;
}

export async function createUser({ email, name, passwordHash }) {
  const user = { userId: randomUUID(), email: email.toLowerCase().trim(), name, passwordHash, createdAt: Date.now() };
  if (!(await createDoc(emailKey(email), user))) return null;
  await createDoc(accountKey(user.userId), newAccount(user.userId, name));
  return user;
}

export async function getAccount(userId) {
  return (await readRow(accountKey(userId)))?.data || null;
}

// Read-modify-write with optimistic locking on any JSON document.
// `fn` mutates the document and may return a result; returning { skipWrite: true, ... } skips the write.
export async function updateDoc(pathname, fn) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const cur = await readRow(pathname);
    if (!cur) throw new Error('Not found');
    const doc = cur.data;
    const result = await fn(doc);
    if (result?.skipWrite) return { doc, result };
    const rows = await sql`UPDATE docs SET data = ${JSON.stringify(doc)}::jsonb, version = version + 1, updated_at = now()
                           WHERE key = ${pathname} AND version = ${cur.version} RETURNING version`;
    if (rows.length) return { doc, result };
    console.warn('Version conflict on', pathname, 'attempt', attempt);
    await new Promise((r) => setTimeout(r, 120 * (attempt + 1)));
  }
  throw new Error('Too many concurrent updates, please retry');
}

export async function updateAccount(userId, fn) {
  try {
    const { doc, result } = await updateDoc(accountKey(userId), fn);
    return { account: doc, result };
  } catch (e) {
    if (e.message === 'Not found') throw new Error('Account not found');
    throw e;
  }
}

// Durable brute-force protection: after MAX_FAILS wrong passwords the account is locked for LOCK_MS.
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;

export function loginLockedFor(user) {
  return user?.lockedUntil && user.lockedUntil > Date.now() ? Math.ceil((user.lockedUntil - Date.now()) / 60000) : 0;
}

export async function recordLoginResult(email, ok) {
  try {
    await updateDoc(emailKey(email), (u) => {
      if (ok) {
        if (!u.failedLogins && !u.lockedUntil) return { skipWrite: true };
        u.failedLogins = 0;
        delete u.lockedUntil;
        return;
      }
      u.failedLogins = (u.failedLogins || 0) + 1;
      if (u.failedLogins >= MAX_FAILS) {
        u.lockedUntil = Date.now() + LOCK_MS;
        u.failedLogins = 0;
      }
    });
  } catch (e) {
    console.warn('Could not record login attempt', e?.message);
  }
}

export async function readDoc(pathname) {
  return (await readRow(pathname))?.data || null;
}

// Permanently deletes a user's login record and paper account (and any legacy copy).
export async function deleteUserData(email, userId) {
  const keys = [emailKey(email), accountKey(userId)];
  await sql`DELETE FROM docs WHERE key = ANY(${keys})`;
  if (process.env.BLOB_READ_WRITE_TOKEN) await blobDel(keys).catch(() => {});
}

// Lightweight connectivity check used by /api/health.
// Exercises create, read, versioned update and delete on a throwaway row.
export async function dbHealth() {
  const t0 = Date.now();
  await ensureTable();
  const key = `health/${randomUUID()}.json`;
  await createDoc(key, { n: 1 });
  const { doc } = await updateDoc(key, (d) => { d.n += 1; });
  await sql`DELETE FROM docs WHERE key = ${key}`;
  return { ok: doc.n === 2, ms: Date.now() - t0 };
}

// Owner-only stats for /admin. Read-only aggregate queries; never returns password hashes.
export async function adminStats() {
  await ensureTable();
  const [totals] = await sql`
    SELECT
      (SELECT count(*) FROM docs WHERE key LIKE 'users/%')::int AS users,
      (SELECT count(*) FROM docs WHERE key LIKE 'users/%' AND created_at > now() - interval '1 day')::int AS users_24h,
      (SELECT count(*) FROM docs WHERE key LIKE 'users/%' AND created_at > now() - interval '7 days')::int AS users_7d,
      (SELECT count(*) FROM docs WHERE key LIKE 'accounts/%' AND updated_at > now() - interval '1 day')::int AS active_24h,
      (SELECT count(*) FROM docs WHERE key LIKE 'accounts/%' AND updated_at > now() - interval '7 days')::int AS active_7d,
      (SELECT coalesce(sum(jsonb_array_length(data->'orders')), 0) FROM docs WHERE key LIKE 'accounts/%')::int AS orders,
      (SELECT count(*) FROM docs WHERE key LIKE 'accounts/%' AND jsonb_array_length(data->'orders') > 0)::int AS traders,
      (SELECT count(*) FROM docs WHERE key LIKE 'leagues/%')::int AS leagues`;
  const daily = await sql`
    SELECT to_char(date(created_at AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM-DD') AS day, count(*)::int AS signups
    FROM docs WHERE key LIKE 'users/%' AND created_at > now() - interval '30 days'
    GROUP BY 1 ORDER BY 1 DESC`;
  const tradesDaily = await sql`
    SELECT to_char(to_timestamp((o->>'createdAt')::bigint / 1000) AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS day, count(*)::int AS orders
    FROM docs, jsonb_array_elements(data->'orders') o
    WHERE key LIKE 'accounts/%' AND (o->>'createdAt')::bigint > (extract(epoch FROM now() - interval '14 days') * 1000)
    GROUP BY 1 ORDER BY 1 DESC`;
  const recent = await sql`
    SELECT data->>'name' AS name, data->>'email' AS email, created_at
    FROM docs WHERE key LIKE 'users/%' ORDER BY created_at DESC LIMIT 50`;
  const leagues = await sql`
    SELECT data->>'name' AS name, key, jsonb_array_length(coalesce(data->'members', '[]'::jsonb))::int AS members, created_at
    FROM docs WHERE key LIKE 'leagues/%' ORDER BY created_at DESC LIMIT 20`;
  return { totals, daily, tradesDaily, recent, leagues };
}
