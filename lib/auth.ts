import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { pool } from './db';

export const COOKIE = 'cp_session';
const key = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error('JWT_SECRET ausente ou curto (mínimo 32 caracteres).');
  return new TextEncoder().encode(s);
};

export type SessionUser = { id: number; email: string; admin: boolean };

export async function signSession(user: { id: number; email: string }) {
  return new SignJWT({ email: user.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key());
}

// Valida o cookie e confere no banco: usuário desativado perde o acesso na hora.
export async function getUser(): Promise<SessionUser | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, key());
    const [rows] = await pool().query<any[]>('select id,email,admin from usuarios where id=? and ativo=1', [Number(payload.sub)]);
    const u = rows[0];
    return u ? { id: u.id, email: u.email, admin: !!u.admin } : null;
  } catch {
    return null;
  }
}

// Para rotas de administração: devolve { user } ou { err } pronto para retornar.
export async function requireAdmin() {
  const user = await getUser();
  if (!user) return { err: NextResponse.json({ error: 'unauthorized' }, { status: 401 }) };
  if (!user.admin) return { err: NextResponse.json({ error: 'forbidden' }, { status: 403 }) };
  return { user };
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const senhaValida = (s: unknown): s is string => typeof s === 'string' && s.length >= 8 && s.length <= 72;
