import { ColourVariant, FootwearModel, SizeEntry } from './types';

export interface VariantFlat {
  m: FootwearModel;
  c: ColourVariant;
  s: SizeEntry;
}

export function displayName(m: Pick<FootwearModel, 'category' | 'model'>): string {
  return m.category || m.model || 'Footwear';
}

export function flattenVariants(models: FootwearModel[]): VariantFlat[] {
  return models.flatMap((m) =>
    (m.colours || []).flatMap((c) => (c.sizes || []).map((s) => ({ m, c, s })))
  );
}

export function variantStatus(s: Pick<SizeEntry, 'qty' | 'min'>): 'Out' | 'Low' | 'OK' {
  return s.qty === 0 ? 'Out' : s.qty < s.min ? 'Low' : 'OK';
}

export function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const max = 520;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function toCsv(rows: Array<Array<string | number | null | undefined>>): string {
  return rows
    .map((r) => r.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
}

export function downloadCsv(filename: string, content: string): void {
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv' }));
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
