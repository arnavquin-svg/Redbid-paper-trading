import { updateAccount } from '@/lib/db';
import { cleanJournal } from '@/lib/journal';
import { withAuth, json, fail } from '@/lib/api';

// Cancel an open order.
export const DELETE = withAuth(async (req, session, { params }) => {
  const { id } = await params;
  const { result } = await updateAccount(session.uid, (acc) => {
    const order = acc.orders.find((o) => o.id === id);
    if (!order || order.status !== 'OPEN') return { skipWrite: true, error: 'Order is not open' };
    order.status = 'CANCELLED';
    order.updatedAt = Date.now();
    return { order };
  });
  if (result.error) return fail(result.error);
  return json(result);
});

// Add or edit the journal entry (reason, tags, confidence, reflection) on any order.
export const PATCH = withAuth(async (req, session, { params }) => {
  const { id } = await params;
  const journal = cleanJournal((await req.json()).journal);
  const { result } = await updateAccount(session.uid, (acc) => {
    const order = acc.orders.find((o) => o.id === id);
    if (!order) return { skipWrite: true, error: 'Order not found' };
    if (journal) order.journal = { ...(order.journal || {}), ...journal, at: order.journal?.at || Date.now(), editedAt: Date.now() };
    else delete order.journal;
    return { order };
  });
  if (result.error) return fail(result.error, 404);
  return json(result);
});
