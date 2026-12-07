import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ensureStoreMeta } from '@/lib/db-helpers';
import { FootwearModelDoc } from '@/models/Footstock';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const meta = await ensureStoreMeta();
    return NextResponse.json({ brands: meta.brands });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load brands';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { name } = (await req.json()) as { name: string };
    const trimmed = String(name ?? '').trim();
    if (!trimmed) {
      return NextResponse.json({ error: 'Enter a brand name.' }, { status: 400 });
    }

    const meta = await ensureStoreMeta();
    if (meta.brands.some((b) => b.toLowerCase() === trimmed.toLowerCase())) {
      return NextResponse.json({ error: 'Brand already exists.' }, { status: 409 });
    }

    meta.brands.push(trimmed);
    await meta.save();
    return NextResponse.json({ brands: meta.brands }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to add brand';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await connectDB();
    const { oldName, newName } = (await req.json()) as {
      oldName: string;
      newName: string;
    };
    const trimmedOld = String(oldName ?? '').trim();
    const trimmedNew = String(newName ?? '').trim();

    if (!trimmedNew) {
      return NextResponse.json({ error: 'Enter a brand name.' }, { status: 400 });
    }

    const meta = await ensureStoreMeta();
    if (
      meta.brands.some(
        (b) =>
          b.toLowerCase() === trimmedNew.toLowerCase() &&
          b.toLowerCase() !== trimmedOld.toLowerCase()
      )
    ) {
      return NextResponse.json({ error: 'That brand already exists.' }, { status: 409 });
    }

    meta.brands = meta.brands.filter((b) => b.toLowerCase() !== trimmedOld.toLowerCase());
    meta.brands.push(trimmedNew);
    await meta.save();

    const escapedOld = trimmedOld.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await FootwearModelDoc.updateMany(
      { brand: { $regex: new RegExp(`^${escapedOld}$`, 'i') } },
      { $set: { brand: trimmedNew } }
    );

    return NextResponse.json({ brands: meta.brands });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to rename brand';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const { name } = (await req.json()) as { name: string };
    const trimmed = String(name ?? '').trim();
    if (!trimmed) {
      return NextResponse.json({ error: 'Brand name is required.' }, { status: 400 });
    }

    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const used = await FootwearModelDoc.exists({
      brand: { $regex: new RegExp(`^${escaped}$`, 'i') },
    });
    if (used) {
      return NextResponse.json(
        {
          error:
            'This brand is used by footwear. Rename it instead, or edit those models before removing it.',
        },
        { status: 409 }
      );
    }

    const meta = await ensureStoreMeta();
    meta.brands = meta.brands.filter((b) => b.toLowerCase() !== trimmed.toLowerCase());
    await meta.save();

    return NextResponse.json({ brands: meta.brands });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to remove brand';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
