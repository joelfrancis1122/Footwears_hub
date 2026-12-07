'use client';

import React, { useMemo, useState } from 'react';
import { GENDERS } from '@/lib/constants';
import { compressImage } from '@/lib/client-utils';
import { CategoriesMap, FootwearModel, Gender } from '@/lib/types';

interface AddModelModalProps {
  categories: CategoriesMap;
  brands: string[];
  models: FootwearModel[];
  saving: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
  onSave: (payload: {
    gender: Gender;
    category: string;
    brand: string;
    article: string;
    colours: Array<{
      name: string;
      image: string;
      mrp: number | null;
      sizes: Array<{ size: string; qty: number; min: number }>;
    }>;
  }) => Promise<void>;
}

export default function AddModelModal({
  categories,
  brands,
  models,
  saving,
  onClose,
  onToast,
  onSave,
}: AddModelModalProps) {
  const [gender, setGender] = useState<Gender>('Gents');
  const [category, setCategory] = useState<string>(categories.Gents[0] || '');
  const [brand, setBrand] = useState<string>('');
  const [article, setArticle] = useState<string>('');
  const [coloursInput, setColoursInput] = useState<string>('');
  const [sizesInput, setSizesInput] = useState<string>('');

  const [colourImages, setColourImages] = useState<Record<string, string>>({});
  const [colourMRPs, setColourMRPs] = useState<Record<string, string>>({});
  const [openingMap, setOpeningMap] = useState<Record<string, { qty: string; min: string }>>({});

  const allBrands = useMemo(() => {
    const set = new Set<string>([
      ...brands,
      ...models.map((m) => (m.brand || '').trim()).filter(Boolean),
    ]);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [brands, models]);

  const parsedColours = useMemo(
    () =>
      Array.from(
        new Set(
          coloursInput
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean)
        )
      ),
    [coloursInput]
  );

  const rawColours = useMemo(
    () =>
      coloursInput
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
    [coloursInput]
  );

  const rawSizes = useMemo(
    () =>
      sizesInput
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
    [sizesInput]
  );

  const sizePlaceholder =
    gender === 'Gents'
      ? '6, 7, 8, 9, 10, 11, 12'
      : gender === 'Ladies'
      ? '5, 6, 7, 8, 9, 10, 11, 12'
      : 'Enter the sizes for this model';

  const sizeHint =
    gender === 'Gents'
      ? 'Suggested: 6–10 normal, 11–12 XL. Adjust per model.'
      : gender === 'Ladies'
      ? 'Suggested: 5–9 normal, 10–12 XL. Adjust per model.'
      : 'Enter whichever sizes this model uses.';

  const handleGenderChange = (nextGender: Gender) => {
    setGender(nextGender);
    const cats = categories[nextGender] || [];
    setCategory(cats[0] || '');
  };

  const handleImageChange = async (colourName: string, file?: File) => {
    if (!file) return;
    try {
      const compressed = await compressImage(file);
      setColourImages((prev) => ({ ...prev, [colourName]: compressed }));
    } catch {
      onToast('Could not read this image. Try another photo.');
    }
  };

  const getOpening = (colour: string, size: string) => {
    const key = `${colour}||${size}`;
    return openingMap[key] || { qty: '0', min: '1' };
  };

  const setOpeningField = (colour: string, size: string, field: 'qty' | 'min', val: string) => {
    const key = `${colour}||${size}`;
    setOpeningMap((prev) => ({
      ...prev,
      [key]: {
        qty: prev[key]?.qty ?? '0',
        min: prev[key]?.min ?? '1',
        [field]: val,
      },
    }));
  };

  const adjustMin = (colour: string, size: string, delta: number) => {
    const current = Number(getOpening(colour, size).min) || 0;
    const next = Math.max(0, Math.floor(current) + delta);
    setOpeningField(colour, size, 'min', String(next));
  };

  const handleSubmit = async () => {
    const trimmedArticle = article.trim();
    const trimmedBrand = brand.trim();

    if (!category || !trimmedArticle || !rawColours.length || !rawSizes.length) {
      onToast('Please complete category, article number, colours and sizes.');
      return;
    }
    if (new Set(rawColours.map((x) => x.toLowerCase())).size !== rawColours.length) {
      onToast('Remove duplicate colour names.');
      return;
    }
    if (new Set(rawSizes.map((x) => x.toLowerCase())).size !== rawSizes.length) {
      onToast('Remove duplicate sizes.');
      return;
    }
    if (
      models.some(
        (m) =>
          m.gender === gender &&
          m.brand.trim().toLowerCase() === trimmedBrand.toLowerCase() &&
          m.article.trim().toLowerCase() === trimmedArticle.toLowerCase()
      )
    ) {
      onToast(
        'This article number already exists for this brand and department. You can use the same article number in another department.'
      );
      return;
    }

    const coloursPayload: Array<{
      name: string;
      image: string;
      mrp: number | null;
      sizes: Array<{ size: string; qty: number; min: number }>;
    }> = [];

    for (const cName of rawColours) {
      const mrpRaw = colourMRPs[cName];
      if (mrpRaw !== undefined && mrpRaw !== '' && (!Number.isFinite(Number(mrpRaw)) || Number(mrpRaw) < 0)) {
        onToast('Enter a valid MRP of 0 or more for each colour.');
        return;
      }
      const sizesPayload: Array<{ size: string; qty: number; min: number }> = [];
      for (const sName of rawSizes) {
        const { qty: qtyStr, min: minStr } = getOpening(cName, sName);
        const qty = Number(qtyStr);
        const min = Number(minStr);
        if (!Number.isInteger(qty) || qty < 0 || !Number.isInteger(min) || min < 0) {
          onToast('Opening stock and preset values must be whole numbers of 0 or more.');
          return;
        }
        sizesPayload.push({ size: sName, qty, min });
      }
      coloursPayload.push({
        name: cName,
        image: colourImages[cName] || '',
        mrp: mrpRaw === undefined || mrpRaw === '' ? null : Number(mrpRaw),
        sizes: sizesPayload,
      });
    }

    await onSave({
      gender,
      category,
      brand: trimmedBrand,
      article: trimmedArticle,
      colours: coloursPayload,
    });
  };

  const genderCats = categories[gender] || [];

  return (
    <>
      <h3>Add footwear model</h3>
      <div className="formgrid">
        <div className="formgroup">
          <label>Department</label>
          <select
            className="field"
            value={gender}
            onChange={(e) => handleGenderChange(e.target.value as Gender)}
          >
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="formgroup">
          <label>Category</label>
          <select
            className="field"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {genderCats.length ? (
              genderCats.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))
            ) : (
              <option value="">Add a category first</option>
            )}
          </select>
        </div>

        <div className="formgroup">
          <label>Brand</label>
          <select className="field" value={brand} onChange={(e) => setBrand(e.target.value)}>
            <option value="">Select brand (optional)</option>
            {allBrands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div className="formgroup">
          <label>Article number</label>
          <input
            className="field"
            placeholder="e.g. WC4843"
            value={article}
            onChange={(e) => setArticle(e.target.value)}
          />
        </div>

        <div className="formgroup full">
          <label>Colours (comma separated)</label>
          <input
            className="field"
            placeholder="Black, White, Grey"
            value={coloursInput}
            onChange={(e) => setColoursInput(e.target.value)}
          />
          <div className="note">
            Enter colours separated by commas to configure MRP, photos, and opening stock below.
          </div>
        </div>

        <div className="formgroup full">
          <label>MRP and photos for each colour</label>
          <div className="note">
            Enter the MRP in rupees for each colour. You can change it later from Edit, just like
            the colour photo.
          </div>
          <div style={{ marginTop: 6 }}>
            {parsedColours.length ? (
              parsedColours.map((name) => (
                <div key={name} className="panel" style={{ padding: 10, margin: '7px 0' }}>
                  <strong>{name}</strong>
                  <div className="formgroup" style={{ margin: '8px 0 4px' }}>
                    <label>MRP (₹) for {name}</label>
                    <input
                      className="field"
                      type="number"
                      min="0"
                      step="1"
                      placeholder="e.g. 329"
                      value={colourMRPs[name] ?? ''}
                      onChange={(e) =>
                        setColourMRPs((prev) => ({ ...prev, [name]: e.target.value }))
                      }
                    />
                  </div>
                  <label className="note">Photo for this colour</label>
                  <input
                    className="field"
                    style={{ marginTop: 7 }}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageChange(name, e.target.files?.[0])}
                  />
                  <div className="photo-preview">
                    {colourImages[name] ? (
                      <>
                        <img src={colourImages[name]} alt={`${name} photo`} />
                        <span className="note">{name} photo ready</span>
                      </>
                    ) : (
                      <span className="note">No photo selected yet.</span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <span className="note">Enter colour names first.</span>
            )}
          </div>
        </div>

        <div className="formgroup full">
          <label>Sizes (comma separated)</label>
          <input
            className="field"
            placeholder={sizePlaceholder}
            value={sizesInput}
            onChange={(e) => setSizesInput(e.target.value)}
          />
          <div className="note">{sizeHint}</div>
        </div>

        <div className="formgroup full">
          <label>Opening stock and preset for each size</label>
          <div className="note">
            Enter the opening pairs separately for every colour and size. Use − / + to adjust each
            size’s minimum stock preset. A preset of 1 means stock of 1 pair is still in stock.
          </div>
          <div style={{ marginTop: 6 }}>
            {parsedColours.length && rawSizes.length ? (
              parsedColours.map((colour) => (
                <div key={colour} className="opening-colour">
                  <div className="opening-colour-title">{colour}</div>
                  <div className="opening-row">
                    <span className="opening-label">Size</span>
                    <span className="opening-label">Opening pairs</span>
                    <span className="opening-label">Preset minimum</span>
                  </div>
                  {rawSizes.map((size) => {
                    const val = getOpening(colour, size);
                    return (
                      <div key={size} className="opening-row">
                        <strong>{size}</strong>
                        <input
                          className="field"
                          type="number"
                          min="0"
                          step="1"
                          value={val.qty}
                          aria-label={`${colour} size ${size} opening pairs`}
                          onChange={(e) => setOpeningField(colour, size, 'qty', e.target.value)}
                        />
                        <div className="opening-stepper">
                          <button
                            type="button"
                            className="stepbtn"
                            aria-label="Decrease preset"
                            onClick={() => adjustMin(colour, size, -1)}
                          >
                            −
                          </button>
                          <input
                            className="field"
                            type="number"
                            min="0"
                            step="1"
                            value={val.min}
                            aria-label={`${colour} size ${size} preset minimum`}
                            onChange={(e) => setOpeningField(colour, size, 'min', e.target.value)}
                          />
                          <button
                            type="button"
                            className="stepbtn"
                            aria-label="Increase preset"
                            onClick={() => adjustMin(colour, size, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))
            ) : (
              <span className="note">Enter colour names and sizes first.</span>
            )}
          </div>
        </div>
      </div>

      <div className="modalactions">
        <button className="btn secondary" type="button" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button className="btn" type="button" onClick={handleSubmit} disabled={saving}>
          {saving ? 'Saving…' : 'Save model'}
        </button>
      </div>
    </>
  );
}
