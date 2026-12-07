export type Gender = 'Gents' | 'Ladies' | 'Boys' | 'Girls';

export type CategoriesMap = Record<Gender, string[]>;

export interface SizeEntry {
  id: string;
  size: string;
  qty: number;
  min: number;
}

export interface ColourVariant {
  id: string;
  name: string;
  hex: string;
  image: string;
  mrp: number | null;
  sizes: SizeEntry[];
}

export interface FootwearModel {
  id: string;
  gender: Gender;
  category: string;
  brand: string;
  model: string;
  article: string;
  colours: ColourVariant[];
}

export interface StockHistoryEntry {
  id: string;
  date: string;
  model: string;
  article: string;
  colour: string;
  size: string;
  qty: number;
  reason: string;
}

export interface FootstockDatabase {
  categories: CategoriesMap;
  brands: string[];
  models: FootwearModel[];
  history: StockHistoryEntry[];
}
