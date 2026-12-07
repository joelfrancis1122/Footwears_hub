import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { connectDB } from '@/lib/mongodb';
import { colourHex, GENDERS } from '@/lib/constants';
import { ensureStoreMeta, sanitizeHistory, sanitizeModel } from '@/lib/db-helpers';
import { FootwearModelDoc, StockHistoryDoc } from '@/models/Footstock';
import { FootwearModel, Gender, StockHistoryEntry } from '@/lib/types';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

function displayName(m: { category?: string; model?: unknown }) {
  return m.category || (typeof m.model === 'string' ? m.model : '') || 'Footwear';
}

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;
    const body = await req.json();

    const modelDoc = await FootwearModelDoc.findOne({ id });
    if (!modelDoc) {
      return NextResponse.json({ error: 'Model not found.' }, { status: 404 });
    }

    const action = body.action as string;
    const addedHistory: StockHistoryEntry[] = [];
    let updatedBrands: string[] | undefined;

    switch (action) {
      case 'updateDetails': {
        const brand = String(body.brand ?? '').trim();
        const article = String(body.article ?? '').trim();
        const gender = body.gender as Gender;
        const category = String(body.category ?? '').trim();

        if (!article) {
          return NextResponse.json({ error: 'Enter an article number.' }, { status: 400 });
        }
        if (!GENDERS.includes(gender)) {
          return NextResponse.json({ error: 'Invalid department.' }, { status: 400 });
        }

        const others = await FootwearModelDoc.find({ id: { $ne: id }, gender }).lean();
        const duplicate = others.some(
          (x) =>
            (x.brand || '').trim().toLowerCase() === brand.toLowerCase() &&
            x.article.trim().toLowerCase() === article.toLowerCase()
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

        modelDoc.brand = brand;
        modelDoc.article = article;
        modelDoc.gender = gender;
        modelDoc.category = category;
        modelDoc.set('model', category);

        if (brand) {
          const meta = await ensureStoreMeta();
          if (!meta.brands.some((b) => b.toLowerCase() === brand.toLowerCase())) {
            meta.brands.push(brand);
            await meta.save();
          }
          updatedBrands = meta.brands;
        }
        break;
      }

      case 'saveColourMRP': {
        const colour = modelDoc.colours.find((c) => c.id === body.colourId);
        if (!colour) {
          return NextResponse.json({ error: 'Colour variant not found.' }, { status: 404 });
        }
        const raw = body.mrp;
        if (raw === null || raw === undefined || raw === '') {
          colour.mrp = null;
        } else {
          const num = Number(raw);
          if (!Number.isFinite(num) || num < 0) {
            return NextResponse.json(
              { error: 'Enter a valid MRP of 0 or more.' },
              { status: 400 }
            );
          }
          colour.mrp = num;
        }
        break;
      }

      case 'updateColourPhoto': {
        const colour = modelDoc.colours.find((c) => c.id === body.colourId);
        if (!colour) {
          return NextResponse.json({ error: 'Colour variant not found.' }, { status: 404 });
        }
        colour.image = typeof body.image === 'string' ? body.image : '';
        break;
      }

      case 'savePreset': {
        const colour = modelDoc.colours.find((c) => c.id === body.colourId);
        const sizeObj = colour?.sizes.find((s) => s.id === body.sizeId);
        if (!sizeObj) {
          return NextResponse.json({ error: 'Size not found.' }, { status: 404 });
        }
        const min = Number(body.min);
        if (!Number.isInteger(min) || min < 0) {
          return NextResponse.json(
            { error: 'Enter a whole number of 0 or more.' },
            { status: 400 }
          );
        }
        sizeObj.min = min;
        break;
      }

      case 'addSize': {
        const colour = modelDoc.colours.find((c) => c.id === body.colourId);
        if (!colour) {
          return NextResponse.json({ error: 'Colour variant not found.' }, { status: 404 });
        }
        const sizeVal = String(body.size ?? '').trim();
        if (!sizeVal) {
          return NextResponse.json({ error: 'Enter a size.' }, { status: 400 });
        }
        if (colour.sizes.some((s) => s.size.toLowerCase() === sizeVal.toLowerCase())) {
          return NextResponse.json(
            { error: 'This size already exists for this colour.' },
            { status: 409 }
          );
        }
        const qty = Math.max(0, Math.floor(Number(body.qty) || 0));
        const min = Math.max(0, Math.floor(Number(body.min) || 0));
        const newSize = { id: crypto.randomUUID(), size: sizeVal, qty, min };
        colour.sizes.push(newSize);

        if (qty > 0) {
          const hist = await StockHistoryDoc.create({
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            model: displayName(modelDoc),
            article: modelDoc.article,
            colour: colour.name,
            size: newSize.size,
            qty,
            reason: 'Opening stock / size added',
          });
          addedHistory.push(sanitizeHistory(hist.toObject()));
        }
        break;
      }

      case 'removeSize': {
        const colour = modelDoc.colours.find((c) => c.id === body.colourId);
        const sizeObj = colour?.sizes.find((s) => s.id === body.sizeId);
        if (!colour || !sizeObj) {
          return NextResponse.json({ error: 'Size not found.' }, { status: 404 });
        }
        if (sizeObj.qty > 0) {
          const hist = await StockHistoryDoc.create({
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            model: displayName(modelDoc),
            article: modelDoc.article,
            colour: colour.name,
            size: sizeObj.size,
            qty: -sizeObj.qty,
            reason: 'Size removed from active inventory',
          });
          addedHistory.push(sanitizeHistory(hist.toObject()));
        }
        colour.sizes = colour.sizes.filter((s) => s.id !== body.sizeId);
        break;
      }

      case 'addColour': {
        const name = String(body.name ?? '').trim();
        if (!name) {
          return NextResponse.json({ error: 'Enter a colour name.' }, { status: 400 });
        }
        if (modelDoc.colours.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
          return NextResponse.json({ error: 'That colour already exists.' }, { status: 409 });
        }
        const mrpRaw = body.mrp;
        const mrp =
          mrpRaw === null || mrpRaw === undefined || mrpRaw === '' ? null : Number(mrpRaw);
        if (mrp !== null && (!Number.isFinite(mrp) || mrp < 0)) {
          return NextResponse.json(
            { error: 'Enter a valid MRP of 0 or more.' },
            { status: 400 }
          );
        }
        const qty = Math.max(0, Math.floor(Number(body.qty) || 0));
        const template = modelDoc.colours[0]?.sizes || [];
        modelDoc.colours.push({
          id: crypto.randomUUID(),
          name,
          hex: colourHex(name),
          image: '',
          mrp,
          sizes: template.map((s) => ({
            id: crypto.randomUUID(),
            size: s.size,
            qty,
            min: s.min,
          })),
        });
        break;
      }

      case 'removeColour': {
        if (modelDoc.colours.length <= 1) {
          return NextResponse.json(
            {
              error:
                'A model must have at least one colour. To remove the entire model, use "Remove this model".',
            },
            { status: 400 }
          );
        }
        const colour = modelDoc.colours.find((c) => c.id === body.colourId);
        if (!colour) {
          return NextResponse.json({ error: 'Colour variant not found.' }, { status: 404 });
        }
        const logsToCreate = colour.sizes
          .filter((s) => s.qty > 0)
          .map((s) => ({
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            model: displayName(modelDoc),
            article: modelDoc.article,
            colour: colour.name,
            size: s.size,
            qty: -s.qty,
            reason: 'Colour removed from active inventory',
          }));
        if (logsToCreate.length > 0) {
          const inserted = await StockHistoryDoc.insertMany(logsToCreate);
          inserted.forEach((h) => addedHistory.push(sanitizeHistory(h.toObject())));
        }
        modelDoc.colours = modelDoc.colours.filter((c) => c.id !== body.colourId);
        break;
      }

      default:
        return NextResponse.json({ error: 'Unknown model update action.' }, { status: 400 });
    }

    modelDoc.markModified('colours');
    await modelDoc.save();

    return NextResponse.json({
      model: sanitizeModel(modelDoc.toObject() as unknown as FootwearModel),
      addedHistory,
      ...(updatedBrands ? { brands: updatedBrands } : {}),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to update model';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, context: RouteContext) {
  try {
    await connectDB();
    const { id } = await context.params;
    const modelDoc = await FootwearModelDoc.findOne({ id });
    if (!modelDoc) {
      return NextResponse.json({ error: 'Model not found.' }, { status: 404 });
    }

    const logsToCreate: StockHistoryEntry[] = [];
    for (const c of modelDoc.colours) {
      for (const s of c.sizes) {
        if (s.qty > 0) {
          logsToCreate.push({
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            model: displayName(modelDoc),
            article: modelDoc.article,
            colour: c.name,
            size: s.size,
            qty: -s.qty,
            reason: 'Model removed from active inventory',
          });
        }
      }
    }

    let addedHistory: StockHistoryEntry[] = [];
    if (logsToCreate.length > 0) {
      const inserted = await StockHistoryDoc.insertMany(logsToCreate);
      addedHistory = inserted.map((h) => sanitizeHistory(h.toObject()));
    }

    await FootwearModelDoc.deleteOne({ id });
    return NextResponse.json({ ok: true, deletedId: id, addedHistory });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete model';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
