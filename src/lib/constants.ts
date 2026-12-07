import { CategoriesMap, Gender } from './types';

export const GENDERS: Gender[] = ['Gents', 'Ladies', 'Boys', 'Girls'];

export const INITIAL_CATEGORIES: CategoriesMap = {
  Gents: [
    'Covering PU',
    'Heals',
    'Trendy PU',
    'Kohlapuris',
    'V straps',
    'PU shoes',
    'Loafers',
    'Formal shoes',
    'Sports shoes',
    'Rubber shoes',
    'Crocs',
    'Sliders',
    'Back straps',
    'School shoes',
    'School sandals',
    'Safety shoe',
    'Working models',
    'Ortho',
    'Slipers',
  ],
  Ladies: [
    'Flat PU slide',
    'Flat PU',
    'Simple PU',
    'CK 10 model',
    'V straps',
    'Open shoes',
    'Full covering shoes',
    'Formal shoes',
    'Black shoes',
    'Rubber shoes',
    'Crocs',
    'Sliders',
    'Back straps',
    'School shoes',
    'School sandals',
    'Working model',
    'Normal slippers',
    'Soft slippers',
    'Ortho',
  ],
  Boys: ['Backstraps', 'Crocs', 'Slides', 'Slippers', 'Shoes', 'School Sandals', 'School shoes'],
  Girls: ['Backstraps', 'Crocs', 'Slides', 'Slippers', 'Shoes', 'School Sandals', 'School shoes'],
};

const COLOUR_MAP: Record<string, string> = {
  black: '#252525',
  white: '#f7f7f7',
  grey: '#9ca3af',
  gray: '#9ca3af',
  red: '#d34b4b',
  blue: '#3975bd',
  navy: '#172b4d',
  green: '#36966a',
  brown: '#8b5e3c',
  pink: '#e99ab5',
  yellow: '#e6c84a',
  beige: '#d9c7a2',
};

export function colourHex(name: string): string {
  return COLOUR_MAP[name.trim().toLowerCase()] || '#a0a0a0';
}

export function formatMRP(value: number | null | undefined): string {
  if (value !== undefined && value !== null && Number.isFinite(Number(value))) {
    return `₹${Number(value).toLocaleString('en-IN')}`;
  }
  return 'MRP not set';
}
