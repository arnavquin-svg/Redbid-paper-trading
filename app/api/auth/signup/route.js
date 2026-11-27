import bcrypt from 'bcryptjs';
import { createUser, findUserByEmail } from '@/lib/db';
import { createSession } from '@/lib/session';
import { json, fail } from '@/lib/api';

// Strip control characters and angle brackets from display names.
const cleanName = (s) => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);

export async function POST(req) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = cleanName(body.name);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (name.length < 2) return fail('Please enter your name');
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail('Please enter a valid email');
    if (password.length < 8) return fail('Password must be at least 8 characters');
    if (password.length > 72) return fail('Password must be at most 72 characters');
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return fail('Password must contain at least one letter and one number');
    if (password.toLowerCase().includes(email.split('@')[0]) && email.split('@')[0].length >= 4) return fail("Password shouldn't contain your email name");
    if (await findUserByEmail(email)) return fail('An account with this email already exists', 409);
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await createUser({ email, name, passwordHash });
    if (!user) return fail('An account with this email already exists', 409);
    await createSession(user);
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return fail('Could not create account. Please try again.', 500);
  }
}
