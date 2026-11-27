import bcrypt from 'bcryptjs';
import { findUserByEmail, recordLoginResult, loginLockedFor } from '@/lib/db';
import { createSession } from '@/lib/session';
import { json, fail } from '@/lib/api';

// Compared against when the email doesn't exist, so a wrong email takes as long as a wrong password
// (stops attackers from discovering which emails have accounts by timing the response).
const DUMMY_HASH = '$2b$12$ET7A6hvWa6979ysqhaLYv.EROXHecEOMfrkmeJ6SDpr0imfuhTBFy';

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || '').trim().toLowerCase().slice(0, 254);
    const password = String(body.password || '').slice(0, 200);
    const user = email ? await findUserByEmail(email) : null;

    const lockedMins = loginLockedFor(user);
    if (lockedMins) return fail(`Too many wrong attempts. Try again in ${lockedMins} minute${lockedMins > 1 ? 's' : ''}.`, 429);

    const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
    if (!user || !ok) {
      if (user) await recordLoginResult(email, false);
      return fail('Incorrect email or password', 401);
    }
    await recordLoginResult(email, true);
    await createSession(user);
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return fail('Could not log in. Please try again.', 500);
  }
}
