import { cookies } from 'next/headers';
import { COOKIE, signToken, verifyToken } from './token';

export { COOKIE };

export async function createSession(user) {
  const token = await signToken(user);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getSession() {
  return verifyToken((await cookies()).get(COOKIE)?.value);
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}
