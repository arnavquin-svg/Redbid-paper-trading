// Who can open /admin. Set ADMIN_EMAILS (comma-separated) in Vercel to change it.
const DEFAULT = 'arnavquin@gmail.com';
export function isAdmin(session) {
  if (!session?.email) return false;
  const list = (process.env.ADMIN_EMAILS || DEFAULT).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return list.includes(String(session.email).toLowerCase());
}
