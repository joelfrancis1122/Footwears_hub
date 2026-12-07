import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { sanitizeHistory } from '@/lib/db-helpers';
import { StockHistoryDoc } from '@/models/Footstock';
import { StockHistoryEntry } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectDB();
    const docs = await StockHistoryDoc.find({}).sort({ date: -1 }).limit(1000).lean();
    return NextResponse.json({
      history: docs.map((h) => sanitizeHistory(h as StockHistoryEntry)),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load history';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
