import { updateAccount, newAccount } from '@/lib/db';
import { withAuth, json } from '@/lib/api';

// Resets the paper account to the starting virtual balances. Keeps the watchlist and league memberships;
// leagues treat a reset as disqualification so nobody can wipe out a bad run mid-competition.
export const POST = withAuth(async (req, session) => {
  await updateAccount(session.uid, (acc) => {
    const keep = { watchlist: acc.watchlist, leagues: acc.leagues || [], createdAt: acc.createdAt, resets: (acc.resets || 0) + 1 };
    const fresh = newAccount(acc.userId, acc.name);
    for (const k of Object.keys(acc)) delete acc[k];
    Object.assign(acc, fresh, keep);
  });
  return json({ ok: true });
});
