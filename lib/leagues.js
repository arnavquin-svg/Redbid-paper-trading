// Leagues: friends or classmates compete on return from the moment each person joins.
// Fairness rules: everyone is ranked on % return since joining (so account size and join time don't matter);
// resetting your paper account during a league disqualifies you from it.
import { randomInt } from 'crypto';
import { readDoc, createDoc, updateDoc, getAccount, updateAccount } from './db';
import { getUsdInr } from './market';
import { netWorthOf } from './engine';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const MAX_MEMBERS = 100;
const DAY = 86400000;
export const DURATIONS = { '1w': 7, '2w': 14, '1m': 30, '3m': 91, none: null };
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const leagueKey = (code) => `leagues/${code}.json`;
export const cleanCode = (c) => {
  const s = String(c || '').trim().toUpperCase();
  return /^[A-Z0-9]{6}$/.test(s) ? s : null;
};

function newCode() {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

async function memberEntry(userId, name) {
  const [account, usdInr] = await Promise.all([getAccount(userId), getUsdInr()]);
  const baselineInr = await netWorthOf(account, usdInr);
  return { uid: userId, name, joinedAt: Date.now(), baselineInr: r2(baselineInr), baselineResets: account.resets || 0 };
}

export async function createLeague(session, { name, description, duration }) {
  const days = DURATIONS[duration];
  const member = await memberEntry(session.uid, session.name);
  for (let i = 0; i < 5; i++) {
    const code = newCode();
    const league = {
      code, name, description, ownerId: session.uid, createdAt: Date.now(),
      endsAt: days ? Date.now() + days * DAY : null, members: [member], final: null,
    };
    if (await createDoc(leagueKey(code), league)) {
      await updateAccount(session.uid, (acc) => {
        acc.leagues = [...new Set([...(acc.leagues || []), code])];
      });
      return league;
    }
  }
  throw new Error('Could not create a league code, please retry');
}

export async function joinLeague(session, code) {
  const league = await readDoc(leagueKey(code));
  if (!league) return { error: 'No league with that code', status: 404 };
  if (league.endsAt && Date.now() > league.endsAt) return { error: 'This league has already ended', status: 400 };
  if (league.members.some((m) => m.uid === session.uid)) return { league };
  if (league.members.length >= MAX_MEMBERS) return { error: 'This league is full', status: 400 };
  const member = await memberEntry(session.uid, session.name);
  const { doc, result } = await updateDoc(leagueKey(code), (l) => {
    if (l.members.some((m) => m.uid === session.uid)) return { skipWrite: true };
    if (l.members.length >= MAX_MEMBERS) return { skipWrite: true, error: 'This league is full' };
    l.members.push(member);
  });
  if (result?.error) return { error: result.error, status: 400 };
  await updateAccount(session.uid, (acc) => {
    acc.leagues = [...new Set([...(acc.leagues || []), code])];
  });
  return { league: doc };
}

export async function leaveLeague(session, code) {
  await updateDoc(leagueKey(code), (l) => {
    if (!l.members.some((m) => m.uid === session.uid)) return { skipWrite: true };
    l.members = l.members.filter((m) => m.uid !== session.uid);
    if (l.ownerId === session.uid && l.members.length) l.ownerId = l.members[0].uid;
  });
  await updateAccount(session.uid, (acc) => {
    acc.leagues = (acc.leagues || []).filter((c) => c !== code);
  });
}

// Live standings (or the frozen final standings once the league has ended).
export async function standings(code) {
  const league = await readDoc(leagueKey(code));
  if (!league) return null;
  if (league.final) return { league, rows: league.final.rows, final: true, at: league.final.at };

  const usdInr = await getUsdInr();
  const quoteCache = {};
  const accounts = await Promise.all(league.members.map((m) => getAccount(m.uid).catch(() => null)));
  const rows = [];
  for (let i = 0; i < league.members.length; i++) {
    const m = league.members[i];
    const acc = accounts[i];
    if (!acc) continue;
    const nw = await netWorthOf(acc, usdInr, quoteCache);
    const disqualified = (acc.resets || 0) > (m.baselineResets || 0);
    rows.push({
      uid: m.uid, name: m.name, joinedAt: m.joinedAt,
      netWorthInr: r2(nw), baselineInr: m.baselineInr,
      returnPct: disqualified ? null : r2(((nw - m.baselineInr) / m.baselineInr) * 100),
      trades: acc.orders.filter((o) => o.status === 'FILLED' && o.filledAt >= m.joinedAt).length,
      disqualified,
    });
  }
  rows.sort((a, b) => (a.disqualified - b.disqualified) || (b.returnPct ?? -Infinity) - (a.returnPct ?? -Infinity));
  let rank = 0;
  for (const r of rows) r.rank = r.disqualified ? null : ++rank;

  if (league.endsAt && Date.now() > league.endsAt) {
    const final = { at: Date.now(), rows };
    await updateDoc(leagueKey(code), (l) => {
      if (l.final) return { skipWrite: true };
      l.final = final;
    });
    return { league: { ...league, final }, rows, final: true, at: final.at };
  }
  return { league, rows, final: false, at: Date.now() };
}

export function publicLeague(league) {
  return {
    code: league.code, name: league.name, description: league.description, ownerId: league.ownerId,
    createdAt: league.createdAt, endsAt: league.endsAt, memberCount: league.members.length,
  };
}
