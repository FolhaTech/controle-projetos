import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getUser, senhaValida } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// O próprio usuário troca a sua senha informando a atual.
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const { atual, nova } = await req.json().catch(() => ({}));
  if (typeof atual !== 'string' || !senhaValida(nova)) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  const [rows] = await pool().query<any[]>('select senha_hash from usuarios where id=?', [user.id]);
  if (!rows[0] || !(await bcrypt.compare(atual, rows[0].senha_hash))) return NextResponse.json({ error: 'senha_atual' }, { status: 403 });
  await pool().query('update usuarios set senha_hash=? where id=?', [await bcrypt.hash(nova, 10), user.id]);
  return NextResponse.json({ ok: true });
}
