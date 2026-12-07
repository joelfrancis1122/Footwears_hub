import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { GENDERS } from '@/lib/constants';
import { ensureStoreMeta, normalizeCategories } from '@/lib/db-helpers';
import { FootwearModelDoc } from '@/models/Footstock';
import { Gender } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const meta = await ensureStoreMeta();
    return NextResponse.json({ categories: normalizeCategories(meta.categories) });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load categories';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const { gender, name } = (await req.json()) as { gender: Gender; name: string };
    const trimmed = String(name ?? '').trim();

    if (!GENDERS.includes(gender) || !trimmed) {
      return NextResponse.json({ error: 'Enter a valid category name.' }, { status: 400 });
    }

    const meta = await ensureStoreMeta();
    if (meta.categories[gender].some((x) => x.toLowerCase() === trimmed.toLowerCase())) {
      return NextResponse.json({ error: 'Category already exists.' }, { status: 409 });
    }

    meta.categories[gender].push(trimmed);
    meta.markModified('categories');
    await meta.save();

    return NextResponse.json({ categories: normalizeCategories(meta.categories) }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to add category';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await connectDB();
    const { gender, index, newName } = (await req.json()) as {
      gender: Gender;
      index: number;
      newName: string;
    };
    const trimmed = String(newName ?? '').trim();

    if (!GENDERS.includes(gender) || !trimmed) {
      return NextResponse.json({ error: 'Enter a valid category name.' }, { status: 400 });
    }

    const meta = await ensureStoreMeta();
    const oldName = meta.categories[gender]?.[index];
    if (!oldName) {
      return NextResponse.json({ error: 'Category not found.' }, { status: 404 });
    }

    meta.categories[gender][index] = trimmed;
    meta.markModified('categories');
    await meta.save();

    await FootwearModelDoc.updateMany(
      { gender, category: oldName },
      { $set: { category: trimmed, model: trimmed } }
    );

    return NextResponse.json({
      categories: normalizeCategories(meta.categories),
      oldName,
      newName: trimmed,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to rename category';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await connectDB();
    const { gender, index } = (await req.json()) as { gender: Gender; index: number };
    if (!GENDERS.includes(gender)) {
      return NextResponse.json({ error: 'Invalid department.' }, { status: 400 });
    }

    const meta = await ensureStoreMeta();
    const oldName = meta.categories[gender]?.[index];
    if (!oldName) {
      return NextResponse.json({ error: 'Category not found.' }, { status: 404 });
    }

    meta.categories[gender].splice(index, 1);
    meta.markModified('categories');
    await meta.save();

    await FootwearModelDoc.updateMany(
      { gender, category: oldName },
      { $set: { category: `${oldName} (Archived)`, model: `${oldName} (Archived)` } }
    );

    return NextResponse.json({
      categories: normalizeCategories(meta.categories),
      archivedName: `${oldName} (Archived)`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to remove category';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
