// Who can open /admin: the comma-separated emails in the ADMIN_EMAILS environment variable.
// If it isn't set, nobody can.
export function isAdmin(session) {
  if (!session?.email) return false;
  const list = (process.env.ADMIN_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return list.includes(String(session.email).toLowerCase());
}
