import { NextResponse } from 'next/server';
import { getFullSnapshot } from '@/lib/db-helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getFullSnapshot();
    return NextResponse.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load inventory';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
