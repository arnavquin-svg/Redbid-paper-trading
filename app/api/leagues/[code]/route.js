import { standings, leaveLeague, cleanCode, publicLeague } from '@/lib/leagues';
import { withAuth, json, fail } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// League details and leaderboard. Any logged-in user can preview a league before joining.
export const GET = withAuth(async (req, session, { params }) => {
  const code = cleanCode((await params).code);
  if (!code) return fail('Invalid league code', 404);
  const s = await standings(code);
  if (!s) return fail('No league with that code', 404);
  const isMember = s.league.members.some((m) => m.uid === session.uid);
  return json({
    league: publicLeague(s.league), isMember, isOwner: s.league.ownerId === session.uid,
    rows: s.rows.map(({ uid, ...r }) => ({ ...r, isMe: uid === session.uid })), final: s.final, at: s.at,
  });
});

// Leave a league.
export const DELETE = withAuth(async (req, session, { params }) => {
  const code = cleanCode((await params).code);
  if (!code) return fail('Invalid league code', 404);
  await leaveLeague(session, code);
  return json({ ok: true });
});
