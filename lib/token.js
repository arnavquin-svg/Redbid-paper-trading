// JWT helpers (edge-safe: used by middleware and server routes).
import { SignJWT, jwtVerify } from 'jose';

export const COOKIE = 'bp_session';
const ISSUER = 'bullpen';

const key = () => {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') throw new Error('AUTH_SECRET must be set');
    return new TextEncoder().encode('dev-only-secret-change-me-dev-only-secret');
  }
  return new TextEncoder().encode(secret);
};

export async function signToken(user) {
  return new SignJWT({ uid: user.userId, email: user.email, name: user.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(key());
}

export async function verifyToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] });
    return payload;
  } catch {
    return null;
  }
}
