// Tiny JSON document store on top of a private Vercel Blob store.
// Reads bypass the CDN cache (useCache: false) and writes use ETags for safe concurrent updates.
import { put, get, del, BlobPreconditionFailedError, BlobNotFoundError } from '@vercel/blob';
import { createHash, randomUUID } from 'crypto';
import { STARTING_CASH } from './universe';

async function readJSON(pathname) {
  try {
    // identity encoding keeps the strong ETag (compressed responses carry a different, weak one)
    const res = await get(pathname, { access: 'private', useCache: false, headers: { 'accept-encoding': 'identity' } });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    const text = await new Response(res.stream).text();
    return { data: JSON.parse(text), etag: res.blob.etag.replace(/^W\//, '') };
  } catch (e) {
    if (e instanceof BlobNotFoundError || /does not exist|not found/i.test(e?.message || '')) return null;
    throw e;
  }
}

async function writeJSON(pathname, data, { etag, create } = {}) {
  return put(pathname, JSON.stringify(data), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    cacheControlMaxAge: 60,
    ...(create ? { allowOverwrite: false } : etag ? { ifMatch: etag } : { allowOverwrite: true }),
  });
}

const emailKey = (email) => `users/${createHash('sha256').update(email.toLowerCase().trim()).digest('hex')}.json`;
const accountKey = (uid) => `accounts/${uid}.json`;

export async function findUserByEmail(email) {
  return (await readJSON(emailKey(email)))?.data || null;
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

export async function createUser({ email, name, passwordHash }) {
  const user = { userId: randomUUID(), email: email.toLowerCase().trim(), name, passwordHash, createdAt: Date.now() };
  try {
    await writeJSON(emailKey(email), user, { create: true });
  } catch (e) {
    if (/exist|overwrite/i.test(e?.message || '')) return null;
    throw e;
  }
  await writeJSON(accountKey(user.userId), newAccount(user.userId, name), { create: true });
  return user;
}

export async function getAccount(userId) {
  return (await readJSON(accountKey(userId)))?.data || null;
}

// Read-modify-write with optimistic locking on any JSON document.
// `fn` mutates the document and may return a result; returning { skipWrite: true, ... } skips the write.
export async function updateDoc(pathname, fn) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const cur = await readJSON(pathname);
    if (!cur) throw new Error('Not found');
    const doc = cur.data;
    const result = await fn(doc);
    if (result?.skipWrite) return { doc, result };
    try {
      await writeJSON(pathname, doc, { etag: cur.etag });
      return { doc, result };
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError || e?.name === 'BlobPreconditionFailedError') {
        console.warn('ETag conflict on', pathname, 'attempt', attempt);
        await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
        continue;
      }
      throw e;
    }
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
  return (await readJSON(pathname))?.data || null;
}

// Creates a document only if it does not exist yet. Returns false if it already exists.
export async function createDoc(pathname, data) {
  try {
    await writeJSON(pathname, data, { create: true });
    return true;
  } catch (e) {
    if (/exist|overwrite/i.test(e?.message || '')) return false;
    throw e;
  }
}

// Permanently deletes a user's login record and paper account.
export async function deleteUserData(email, userId) {
  await del([emailKey(email), accountKey(userId)]);
}
