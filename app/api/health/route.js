import { dbHealth } from '@/lib/db';

export const dynamic = 'force-dynamic';

// Public health check: confirms the database can create, update and delete a row.
export async function GET() {
  try {
    const r = await dbHealth();
    return Response.json({ ok: r.ok, db: r.ok ? 'ok' : 'error', ms: r.ms }, { status: r.ok ? 200 : 500 });
  } catch (e) {
    console.error('health', e);
    return Response.json({ ok: false, db: 'unreachable' }, { status: 503 });
  }
}
