import { NextResponse } from 'next/server';
import { getSession } from './session';

export const json = (data, status = 200, headers) => NextResponse.json(data, { status, headers });
export const fail = (error, status = 400) => NextResponse.json({ error }, { status });

// Wraps a route handler: requires a logged-in user and turns thrown errors into JSON.
export function withAuth(handler) {
  return async (req, ctx) => {
    const session = await getSession();
    if (!session) return fail('Please log in', 401);
    try {
      return await handler(req, session, ctx);
    } catch (e) {
      // Log the details server-side; never send internal error text to the browser.
      console.error(e);
      const safe = /^(Too many concurrent updates|Account not found)/.test(e?.message || '') ? e.message : 'Something went wrong. Please try again.';
      return fail(safe, 500);
    }
  };
}
