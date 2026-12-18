import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TABLES = ['projetos', 'config'];

async function guard(params: Promise<{ table: string; id: string }>) {
  const { table, id } = await params;
  if (!TABLES.includes(table)) return { err: NextResponse.json({ error: 'not_found' }, { status: 404 }) };
  const user = await getUser();
  if (!user) return { err: NextResponse.json({ error: 'unauthorized' }, { status: 401 }) };
  return { table, id, user };
}

export async function GET(_: Request, ctx: { params: Promise<{ table: string; id: string }> }) {
  const g = await guard(ctx.params);
  if (g.err) return g.err;
  const [rows] = await pool().query<any[]>(`select id,data from \`${g.table}\` where id=?`, [g.id]);
  return NextResponse.json(rows[0] ?? null);
}

export async function PUT(req: Request, ctx: { params: Promise<{ table: string; id: string }> }) {
  const g = await guard(ctx.params);
  if (g.err) return g.err;
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== 'object') return NextResponse.json({ error: 'invalid' }, { status: 400 });
  if (g.id.length > 64) return NextResponse.json({ error: 'invalid' }, { status: 400 });
  const json = JSON.stringify(data);
  if (g.table === 'projetos')
    await pool().query('insert into projetos (id,data,updated_by) values (?,?,?) on duplicate key update data=values(data), updated_by=values(updated_by)', [g.id, json, g.user.id]);
  else
    await pool().query('insert into config (id,data) values (?,?) on duplicate key update data=values(data)', [g.id, json]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_: Request, ctx: { params: Promise<{ table: string; id: string }> }) {
  const g = await guard(ctx.params);
  if (g.err) return g.err;
  await pool().query(`delete from \`${g.table}\` where id=?`, [g.id]);
  return NextResponse.json({ ok: true });
}
