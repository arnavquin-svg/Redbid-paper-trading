import { getAccount, readDoc } from '@/lib/db';
import { createLeague, publicLeague, leagueKey, DURATIONS } from '@/lib/leagues';
import { withAuth, json, fail } from '@/lib/api';

export const dynamic = 'force-dynamic';

// My leagues.
export const GET = withAuth(async (req, session) => {
  const account = await getAccount(session.uid);
  const leagues = (await Promise.all((account.leagues || []).map((c) => readDoc(leagueKey(c)).catch(() => null))))
    .filter(Boolean)
    .map((l) => ({ ...publicLeague(l), me: l.members.find((m) => m.uid === session.uid) || null }))
    .sort((a, b) => b.createdAt - a.createdAt);
  return json({ leagues });
});

// Create a league.
export const POST = withAuth(async (req, session) => {
  const body = await req.json();
  const name = String(body.name || '').trim().slice(0, 40);
  const description = String(body.description || '').trim().slice(0, 140);
  const duration = Object.hasOwn(DURATIONS, body.duration) ? body.duration : '1m';
  if (name.length < 3) return fail('League name must be at least 3 characters');
  const account = await getAccount(session.uid);
  if ((account.leagues || []).length >= 20) return fail('You can be in at most 20 leagues');
  const league = await createLeague(session, { name, description, duration });
  return json({ league: publicLeague(league) });
});
