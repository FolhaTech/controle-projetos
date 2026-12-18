import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { EMAIL_RE, requireAdmin, senhaValida } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const g = await requireAdmin();
  if (g.err) return g.err;
  const [rows] = await pool().query<any[]>('select id,email,ativo,admin,created_at from usuarios order by email');
  return NextResponse.json(rows.map((r) => ({ id: r.id, email: r.email, ativo: !!r.ativo, admin: !!r.admin, created_at: r.created_at })));
}

export async function POST(req: Request) {
  const g = await requireAdmin();
  if (g.err) return g.err;
  const b = await req.json().catch(() => ({}));
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email) || email.length > 190 || !senhaValida(b.password)) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  const [dup] = await pool().query<any[]>('select id from usuarios where email=?', [email]);
  if (dup.length) return NextResponse.json({ error: 'exists' }, { status: 409 });
  await pool().query('insert into usuarios (email,senha_hash,admin) values (?,?,?)', [email, await bcrypt.hash(b.password, 10), b.admin ? 1 : 0]);
  return NextResponse.json({ ok: true });
}
