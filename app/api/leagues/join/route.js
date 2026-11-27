import { joinLeague, cleanCode, publicLeague } from '@/lib/leagues';
import { getAccount } from '@/lib/db';
import { withAuth, json, fail } from '@/lib/api';

export const POST = withAuth(async (req, session) => {
  const code = cleanCode((await req.json()).code);
  if (!code) return fail('Enter a valid 6-character league code');
  const account = await getAccount(session.uid);
  if ((account.leagues || []).length >= 20 && !(account.leagues || []).includes(code)) return fail('You can be in at most 20 leagues');
  const r = await joinLeague(session, code);
  if (r.error) return fail(r.error, r.status);
  return json({ league: publicLeague(r.league) });
});
