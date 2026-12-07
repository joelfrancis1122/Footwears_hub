import { connectDB } from '@/lib/mongodb';
import { INITIAL_CATEGORIES } from '@/lib/constants';
import {
  FootwearModelDoc,
  StockHistoryDoc,
  StoreMetaModel,
} from '@/models/Footstock';
import { CategoriesMap, FootwearModel, StockHistoryEntry } from '@/lib/types';

export async function ensureStoreMeta() {
  await connectDB();
  let meta = await StoreMetaModel.findOne({ key: 'default' });
  if (!meta) {
    meta = await StoreMetaModel.create({
      key: 'default',
      categories: {
        Gents: [...INITIAL_CATEGORIES.Gents],
        Ladies: [...INITIAL_CATEGORIES.Ladies],
        Boys: [...INITIAL_CATEGORIES.Boys],
        Girls: [...INITIAL_CATEGORIES.Girls],
      },
      brands: [],
    });
  }
  return meta;
}

export function sanitizeModel(doc: FootwearModel): FootwearModel {
  return {
    id: doc.id,
    gender: doc.gender,
    category: doc.category,
    brand: doc.brand || '',
    model: doc.model || doc.category,
    article: doc.article,
    colours: (doc.colours || []).map((c) => ({
      id: c.id,
      name: c.name,
      hex: c.hex || '#a0a0a0',
      image: c.image || '',
      mrp: c.mrp ?? null,
      sizes: (c.sizes || []).map((s) => ({
        id: s.id,
        size: String(s.size),
        qty: Number(s.qty) || 0,
        min: Number(s.min) || 0,
      })),
    })),
  };
}

export function sanitizeHistory(doc: StockHistoryEntry): StockHistoryEntry {
  return {
    id: doc.id,
    date: doc.date,
    model: doc.model,
    article: doc.article,
    colour: doc.colour,
    size: String(doc.size),
    qty: Number(doc.qty),
    reason: doc.reason,
  };
}

export function normalizeCategories(raw?: Partial<CategoriesMap>): CategoriesMap {
  return {
    Gents: Array.isArray(raw?.Gents) ? raw.Gents : [...INITIAL_CATEGORIES.Gents],
    Ladies: Array.isArray(raw?.Ladies) ? raw.Ladies : [...INITIAL_CATEGORIES.Ladies],
    Boys: Array.isArray(raw?.Boys) ? raw.Boys : [...INITIAL_CATEGORIES.Boys],
    Girls: Array.isArray(raw?.Girls) ? raw.Girls : [...INITIAL_CATEGORIES.Girls],
  };
}

export async function getFullSnapshot() {
  const meta = await ensureStoreMeta();
  const [modelsRaw, historyRaw] = await Promise.all([
    FootwearModelDoc.find({}).sort({ createdAt: 1 }).lean(),
    StockHistoryDoc.find({}).sort({ date: -1 }).limit(1000).lean(),
  ]);

  const models = modelsRaw.map((m) => sanitizeModel(m as FootwearModel));
  const history = historyRaw.map((h) => sanitizeHistory(h as StockHistoryEntry));

  // Merge any brands present on models into meta.brands list
  const brandsSet = new Map<string, string>();
  for (const b of meta.brands || []) {
    const trimmed = b.trim();
    if (trimmed && !brandsSet.has(trimmed.toLowerCase())) {
      brandsSet.set(trimmed.toLowerCase(), trimmed);
    }
  }
  for (const m of models) {
    const trimmed = (m.brand || '').trim();
    if (trimmed && !brandsSet.has(trimmed.toLowerCase())) {
      brandsSet.set(trimmed.toLowerCase(), trimmed);
    }
  }

  return {
    categories: normalizeCategories(meta.categories),
    brands: Array.from(brandsSet.values()),
    models,
    history,
  };
}
