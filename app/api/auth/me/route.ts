import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const u = await getUser();
  return u ? NextResponse.json({ email: u.email, admin: u.admin }) : NextResponse.json({ error: 'unauthorized' }, { status: 401 });
}
