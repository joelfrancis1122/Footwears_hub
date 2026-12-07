import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { connectDB } from '@/lib/mongodb';
import { colourHex } from '@/lib/constants';
import { ensureStoreMeta, getFullSnapshot, normalizeCategories } from '@/lib/db-helpers';
import { FootwearModelDoc, StockHistoryDoc } from '@/models/Footstock';
import { FootstockDatabase } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const payload = (await req.json()) as Partial<FootstockDatabase>;

    const meta = await ensureStoreMeta();
    if (payload.categories) {
      meta.categories = normalizeCategories(payload.categories);
    }
    if (Array.isArray(payload.brands)) {
      const merged = new Set([...meta.brands, ...payload.brands.map((b) => b.trim()).filter(Boolean)]);
      meta.brands = Array.from(merged);
    }
    await meta.save();

    if (Array.isArray(payload.models)) {
      for (const m of payload.models) {
        const exists = await FootwearModelDoc.exists({ id: m.id });
        if (!exists) {
          await FootwearModelDoc.create({
            id: m.id || crypto.randomUUID(),
            gender: m.gender,
            category: m.category,
            brand: m.brand || '',
            model: m.model || m.category,
            article: m.article,
            colours: (m.colours || []).map((c) => ({
              id: c.id || crypto.randomUUID(),
              name: c.name,
              hex: c.hex || colourHex(c.name),
              image: c.image || '',
              mrp: c.mrp ?? null,
              sizes: (c.sizes || []).map((s) => ({
                id: s.id || crypto.randomUUID(),
                size: String(s.size),
                qty: Number(s.qty) || 0,
                min: Number(s.min) || 0,
              })),
            })),
          });
        }
      }
    }

    if (Array.isArray(payload.history)) {
      for (const h of payload.history) {
        const exists = await StockHistoryDoc.exists({ id: h.id });
        if (!exists) {
          await StockHistoryDoc.create({
            id: h.id || crypto.randomUUID(),
            date: h.date || new Date().toISOString(),
            model: h.model,
            article: h.article,
            colour: h.colour || '',
            size: String(h.size ?? ''),
            qty: Number(h.qty) || 0,
            reason: h.reason || 'Imported',
          });
        }
      }
    }

    const snapshot = await getFullSnapshot();
    return NextResponse.json(snapshot);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to import local data';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
