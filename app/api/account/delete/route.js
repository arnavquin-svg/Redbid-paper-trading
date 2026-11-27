import bcrypt from 'bcryptjs';
import { findUserByEmail, getAccount, deleteUserData } from '@/lib/db';
import { leaveLeague } from '@/lib/leagues';
import { destroySession } from '@/lib/session';
import { withAuth, json, fail } from '@/lib/api';

// Permanently deletes the logged-in user's account. Requires the password again.
export const POST = withAuth(async (req, session) => {
  const { password } = await req.json().catch(() => ({}));
  const user = await findUserByEmail(session.email);
  if (!user || user.userId !== session.uid) return fail('Account not found', 404);
  if (!(await bcrypt.compare(String(password || '').slice(0, 200), user.passwordHash))) return fail('Incorrect password', 401);
  const account = await getAccount(session.uid);
  for (const code of account?.leagues || []) {
    await leaveLeague(session, code).catch(() => {});
  }
  await deleteUserData(user.email, user.userId);
  await destroySession();
  return json({ ok: true });
});
