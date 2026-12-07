import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { connectDB } from '@/lib/mongodb';
import { colourHex, GENDERS } from '@/lib/constants';
import { ensureStoreMeta, sanitizeModel } from '@/lib/db-helpers';
import { FootwearModelDoc } from '@/models/Footstock';
import { FootwearModel, Gender } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await connectDB();
    const docs = await FootwearModelDoc.find({}).sort({ createdAt: 1 }).lean();
    return NextResponse.json({
      models: docs.map((d) => sanitizeModel(d as FootwearModel)),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch models';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();

    const gender = body.gender as Gender;
    const category = String(body.category ?? '').trim();
    const brand = String(body.brand ?? '').trim();
    const article = String(body.article ?? '').trim();
    const coloursInput = Array.isArray(body.colours) ? body.colours : [];

    if (!GENDERS.includes(gender)) {
      return NextResponse.json({ error: 'Invalid department.' }, { status: 400 });
    }
    if (!category || !article || coloursInput.length === 0) {
      return NextResponse.json(
        { error: 'Please complete category, article number, colours and sizes.' },
        { status: 400 }
      );
    }

    const existing = await FootwearModelDoc.find({ gender }).lean();
    const duplicate = existing.some(
      (m) =>
        (m.brand || '').trim().toLowerCase() === brand.toLowerCase() &&
        m.article.trim().toLowerCase() === article.toLowerCase()
    );
    if (duplicate) {
      return NextResponse.json(
        {
          error:
            'This article number already exists for this brand and department. You can use the same article number in another department.',
        },
        { status: 409 }
      );
    }

    const colours = coloursInput.map(
      (c: {
        name: string;
        image?: string;
        mrp?: number | null;
        sizes?: Array<{ size: string; qty: number; min: number }>;
      }) => {
        const name = String(c.name ?? '').trim();
        const mrp =
          c.mrp === null || c.mrp === undefined || (c.mrp as unknown) === ''
            ? null
            : Number(c.mrp);
        const sizes = (Array.isArray(c.sizes) ? c.sizes : []).map((s) => ({
          id: crypto.randomUUID(),
          size: String(s.size).trim(),
          qty: Math.max(0, Math.floor(Number(s.qty) || 0)),
          min: Math.max(0, Math.floor(Number(s.min) ?? 1)),
        }));
        return {
          id: crypto.randomUUID(),
          name,
          hex: colourHex(name),
          image: typeof c.image === 'string' ? c.image : '',
          mrp: mrp !== null && Number.isFinite(mrp) && mrp >= 0 ? mrp : null,
          sizes,
        };
      }
    );

    const created = await FootwearModelDoc.create({
      id: crypto.randomUUID(),
      gender,
      category,
      brand,
      model: category,
      article,
      colours,
    });

    const meta = await ensureStoreMeta();
    if (brand && !meta.brands.some((b) => b.toLowerCase() === brand.toLowerCase())) {
      meta.brands.push(brand);
      await meta.save();
    }

    return NextResponse.json(
      {
        model: sanitizeModel(created.toObject() as unknown as FootwearModel),
        brands: meta.brands,
      },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create model';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
