import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { connectDB } from '@/lib/mongodb';
import { sanitizeHistory, sanitizeModel } from '@/lib/db-helpers';
import { FootwearModel } from '@/lib/types';
import { FootwearModelDoc, StockHistoryDoc } from '@/models/Footstock';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();

    const { modelId, colourId, sizeId, mode, qty, reason } = body as {
      modelId: string;
      colourId: string;
      sizeId: string;
      mode: 'in' | 'out' | 'set';
      qty: number;
      reason?: string;
    };

    const modelDoc = await FootwearModelDoc.findOne({ id: modelId });
    const colour = modelDoc?.colours.find((c) => c.id === colourId);
    const sizeObj = colour?.sizes.find((s) => s.id === sizeId);

    if (!modelDoc || !colour || !sizeObj) {
      return NextResponse.json(
        { error: 'Footwear model, colour, or size not found.' },
        { status: 404 }
      );
    }

    const amount = Math.max(0, Math.floor(Number(qty) || 0));
    if (mode === 'out' && amount > sizeObj.qty) {
      return NextResponse.json(
        { error: 'Not enough stock. Sale cancelled.' },
        { status: 400 }
      );
    }

    const oldQty = sizeObj.qty;
    const nextQty =
      mode === 'in' ? oldQty + amount : mode === 'out' ? oldQty - amount : amount;
    const delta = nextQty - oldQty;

    sizeObj.qty = nextQty;
    modelDoc.markModified('colours');
    await modelDoc.save();

    const finalReason =
      (reason || '').trim() ||
      (mode === 'in' ? 'Stock received' : mode === 'out' ? 'Sale' : 'Manual adjustment');

    const hist = await StockHistoryDoc.create({
      id: crypto.randomUUID(),
      date: new Date().toISOString(),
      model: modelDoc.category || String(modelDoc.get('model') || 'Footwear'),
      article: modelDoc.article,
      colour: colour.name,
      size: sizeObj.size,
      qty: delta,
      reason: finalReason,
    });

    return NextResponse.json({
      model: sanitizeModel(modelDoc.toObject() as unknown as FootwearModel),
      historyEntry: sanitizeHistory(hist.toObject()),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to adjust stock';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
