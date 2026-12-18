import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { COOKIE, signSession } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Hash válido só para gastar o mesmo tempo quando o e-mail não existe.
const FAKE = bcrypt.hashSync('nao-existe', 10);

export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (typeof email !== 'string' || typeof password !== 'string')
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  const [rows] = await pool().query<any[]>('select id,email,senha_hash from usuarios where email=? and ativo=1', [email.trim().toLowerCase()]);
  const u = rows[0];
  const ok = await bcrypt.compare(password, u?.senha_hash || FAKE);
  if (!u || !ok) return NextResponse.json({ error: 'invalid' }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await signSession(u), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
