import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { requireAdmin, senhaValida } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Administrador: redefine senha, ativa/desativa e muda o perfil de outro usuário.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireAdmin();
  if (g.err) return g.err;
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  const sets: string[] = [];
  const vals: any[] = [];

  if (b.password !== undefined) {
    if (!senhaValida(b.password)) return NextResponse.json({ error: 'invalid' }, { status: 400 });
    sets.push('senha_hash=?'); vals.push(await bcrypt.hash(b.password, 10));
  }
  for (const k of ['ativo', 'admin'] as const) {
    if (b[k] === undefined) continue;
    if (typeof b[k] !== 'boolean') return NextResponse.json({ error: 'invalid' }, { status: 400 });
    // Evita o admin se trancar para fora do sistema.
    if (id === g.user!.id && !b[k]) return NextResponse.json({ error: 'self' }, { status: 400 });
    sets.push(`${k}=?`); vals.push(b[k] ? 1 : 0);
  }
  if (!sets.length) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  const [r]: any = await pool().query(`update usuarios set ${sets.join(',')} where id=?`, [...vals, id]);
  if (!r.affectedRows) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
