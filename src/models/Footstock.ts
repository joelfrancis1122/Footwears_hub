import mongoose, { Schema, Model } from 'mongoose';
import { INITIAL_CATEGORIES } from '@/lib/constants';
import { CategoriesMap, FootwearModel, StockHistoryEntry } from '@/lib/types';

export interface StoreMetaDoc {
  key: string;
  categories: CategoriesMap;
  brands: string[];
}

const StoreMetaSchema = new Schema<StoreMetaDoc>(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    categories: {
      Gents: { type: [String], default: () => [...INITIAL_CATEGORIES.Gents] },
      Ladies: { type: [String], default: () => [...INITIAL_CATEGORIES.Ladies] },
      Boys: { type: [String], default: () => [...INITIAL_CATEGORIES.Boys] },
      Girls: { type: [String], default: () => [...INITIAL_CATEGORIES.Girls] },
    },
    brands: { type: [String], default: [] },
  },
  { timestamps: true }
);

const SizeSchema = new Schema(
  {
    id: { type: String, required: true },
    size: { type: String, required: true },
    qty: { type: Number, required: true, min: 0, default: 0 },
    min: { type: Number, required: true, min: 0, default: 1 },
  },
  { _id: false }
);

const ColourSchema = new Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    hex: { type: String, default: '#a0a0a0' },
    image: { type: String, default: '' },
    mrp: { type: Number, default: null },
    sizes: { type: [SizeSchema], default: [] },
  },
  { _id: false }
);

const FootwearModelSchema = new Schema<FootwearModel>(
  {
    id: { type: String, required: true, unique: true, index: true },
    gender: {
      type: String,
      required: true,
      enum: ['Gents', 'Ladies', 'Boys', 'Girls'],
    },
    category: { type: String, required: true },
    brand: { type: String, default: '' },
    model: { type: String, required: true },
    article: { type: String, required: true },
    colours: { type: [ColourSchema], default: [] },
  },
  { timestamps: true }
);

const StockHistorySchema = new Schema<StockHistoryEntry>(
  {
    id: { type: String, required: true, unique: true, index: true },
    date: { type: String, required: true, index: true },
    model: { type: String, required: true },
    article: { type: String, required: true },
    colour: { type: String, default: '' },
    size: { type: String, default: '' },
    qty: { type: Number, required: true },
    reason: { type: String, required: true },
  },
  { timestamps: true }
);

export const StoreMetaModel: Model<StoreMetaDoc> =
  mongoose.models.StoreMeta || mongoose.model<StoreMetaDoc>('StoreMeta', StoreMetaSchema);

export const FootwearModelDoc: Model<FootwearModel> =
  mongoose.models.FootwearModel ||
  mongoose.model<FootwearModel>('FootwearModel', FootwearModelSchema);

export const StockHistoryDoc: Model<StockHistoryEntry> =
  mongoose.models.StockHistory ||
  mongoose.model<StockHistoryEntry>('StockHistory', StockHistorySchema);
