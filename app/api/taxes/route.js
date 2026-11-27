import { getAccount } from '@/lib/db';
import { buildTaxReport, currentFy } from '@/lib/tax';
import { withAuth, json } from '@/lib/api';

export const dynamic = 'force-dynamic';

export const GET = withAuth(async (req, session) => {
  const p = new URL(req.url).searchParams;
  const fy = Number(p.get('fy')) || currentFy();
  const slab = p.get('slab') != null ? Number(p.get('slab')) : 30;
  const account = await getAccount(session.uid);
  return json(buildTaxReport(account, { fy, slab }));
});
