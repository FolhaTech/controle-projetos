import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TABLES = ['projetos', 'config'];

export async function GET(_: Request, { params }: { params: Promise<{ table: string }> }) {
  const { table } = await params;
  if (!TABLES.includes(table)) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  if (!(await getUser())) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  const [rows] = await pool().query<any[]>(`select id,data from \`${table}\``);
  return NextResponse.json(rows);
}
