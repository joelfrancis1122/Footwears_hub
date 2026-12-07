'use client';

import React, { useMemo, useState } from 'react';
import { GENDERS } from '@/lib/constants';
import { FootwearModel, Gender } from '@/lib/types';

interface AdjustStockModalProps {
  models: FootwearModel[];
  initialModelId?: string;
  initialColourId?: string;
  initialMode?: '' | 'in' | 'out';
  saving: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
  onAdjust: (payload: {
    modelId: string;
    colourId: string;
    sizeId: string;
    mode: 'in' | 'out' | 'set';
    qty: number;
    reason?: string;
  }) => Promise<void>;
}

export default function AdjustStockModal({
  models,
  initialModelId = '',
  initialColourId = '',
  initialMode = '',
  saving,
  onClose,
  onToast,
  onAdjust,
}: AdjustStockModalProps) {
  const initialModel = useMemo(
    () => models.find((m) => m.id === initialModelId),
    [models, initialModelId]
  );

  const [gender, setGender] = useState<string>(initialModel?.gender || '');
  const [category, setCategory] = useState<string>(initialModel?.category || '');
  const [brand, setBrand] = useState<string>(initialModel?.brand ?? '');
  const [modelId, setModelId] = useState<string>(initialModel?.id || '');
  const [colourId, setColourId] = useState<string>(initialColourId || '');
  const [sizeId, setSizeId] = useState<string>('');
  const [action, setAction] = useState<'in' | 'out' | 'set'>(initialMode || 'in');
  const [qty, setQty] = useState<string>('1');
  const [note, setNote] = useState<string>('');

  const categoriesForGender = useMemo(() => {
    if (!gender) return [];
    return Array.from(new Set(models.filter((m) => m.gender === gender).map((m) => m.category)));
  }, [models, gender]);

  const brandsForSelection = useMemo(() => {
    if (!gender || !category) return [];
    return Array.from(
      new Set(models.filter((m) => m.gender === gender && m.category === category).map((m) => m.brand))
    );
  }, [models, gender, category]);

  const articlesForSelection = useMemo(() => {
    if (!gender || !category) return [];
    return models.filter(
      (m) => m.gender === gender && m.category === category && m.brand === brand
    );
  }, [models, gender, category, brand]);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === modelId),
    [models, modelId]
  );

  const selectedColour = useMemo(
    () => selectedModel?.colours.find((c) => c.id === colourId),
    [selectedModel, colourId]
  );

  const handleGenderChange = (val: string) => {
    setGender(val as Gender | '');
    setCategory('');
    setBrand('');
    setModelId('');
    setColourId('');
    setSizeId('');
  };

  const handleCategoryChange = (val: string) => {
    setCategory(val);
    setBrand('');
    setModelId('');
    setColourId('');
    setSizeId('');
  };

  const handleBrandChange = (val: string) => {
    setBrand(val);
    setModelId('');
    setColourId('');
    setSizeId('');
  };

  const handleArticleChange = (val: string) => {
    setModelId(val);
    setColourId('');
    setSizeId('');
  };

  const handleColourChange = (val: string) => {
    setColourId(val);
    setSizeId('');
  };

  const handleSubmit = async () => {
    const m = selectedModel;
    const c = selectedColour;
    const s = c?.sizes.find((x) => x.id === sizeId);
    if (!m || !c || !s) {
      onToast('Select gender, category, brand, article, colour and size.');
      return;
    }
    const n = Math.max(0, Number(qty) || 0);
    if (action === 'out' && n > s.qty) {
      onToast('Not enough stock. Sale cancelled.');
      return;
    }
    await onAdjust({
      modelId: m.id,
      colourId: c.id,
      sizeId: s.id,
      mode: action,
      qty: n,
      reason: note.trim() || undefined,
    });
  };

  return (
    <>
      <h3>
        {initialMode === 'in'
          ? 'Stock in'
          : initialMode === 'out'
          ? 'Stock out'
          : 'Stock in / stock out'}
      </h3>

      <div className="stockselects">
        <div className="formgroup">
          <label>Gender</label>
          <select
            className="field"
            value={gender}
            onChange={(e) => handleGenderChange(e.target.value)}
          >
            <option value="">Select gender</option>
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
            onChange={(e) => handleCategoryChange(e.target.value)}
          >
            <option value="">Select category</option>
            {categoriesForGender.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="formgroup">
          <label>Brand</label>
          <select
            className="field"
            value={gender && category ? brand : ''}
            onChange={(e) => handleBrandChange(e.target.value)}
          >
            <option value="">Select brand</option>
            {brandsForSelection.map((b) => (
              <option key={b || '__empty'} value={b}>
                {b || '(No brand)'}
              </option>
            ))}
          </select>
        </div>

        <div className="formgroup">
          <label>Article number</label>
          <select
            className="field"
            value={modelId}
            onChange={(e) => handleArticleChange(e.target.value)}
          >
            <option value="">Select article</option>
            {articlesForSelection.map((m) => (
              <option key={m.id} value={m.id}>
                {m.article}
              </option>
            ))}
          </select>
        </div>

        <div className="formgroup">
          <label>Colour</label>
          <select
            className="field"
            value={colourId}
            onChange={(e) => handleColourChange(e.target.value)}
          >
            <option value="">Select colour</option>
            {(selectedModel?.colours || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="formgroup">
          <label>Size</label>
          <select className="field" value={sizeId} onChange={(e) => setSizeId(e.target.value)}>
            <option value="">Select size</option>
            {(selectedColour?.sizes || []).map((s) => (
              <option key={s.id} value={s.id}>
                Size {s.size} · {s.qty} in stock
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="formgrid" style={{ marginTop: 10 }}>
        {initialMode === 'in' ? (
          <div className="formgroup">
            <label>Action</label>
            <div
              className="field"
              style={{
                display: 'flex',
                alignItems: 'center',
                background: '#e8f6ef',
                color: '#147a4b',
                fontWeight: 700,
              }}
            >
              Stock received (+)
            </div>
          </div>
        ) : initialMode === 'out' ? (
          <div className="formgroup">
            <label>Action</label>
            <div
              className="field"
              style={{
                display: 'flex',
                alignItems: 'center',
                background: '#fdebec',
                color: '#bd3038',
                fontWeight: 700,
              }}
            >
              Sale / stock out (−)
            </div>
          </div>
        ) : (
          <div className="formgroup">
            <label>Action</label>
            <select
              className="field"
              value={action}
              onChange={(e) => setAction(e.target.value as 'in' | 'out' | 'set')}
            >
              <option value="in">Stock received (+)</option>
              <option value="out">Sale / stock out (−)</option>
              <option value="set">Set exact quantity</option>
            </select>
          </div>
        )}

        <div className="formgroup">
          <label>Pairs</label>
          <input
            className="field"
            type="number"
            min="0"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </div>
      </div>

      <div className="formgroup">
        <label>Note (optional)</label>
        <input
          className="field"
          placeholder="Supplier delivery, sale, correction…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <div className="modalactions">
        <button className="btn secondary" type="button" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button className="btn" type="button" onClick={handleSubmit} disabled={saving}>
          {saving ? 'Updating…' : 'Update stock'}
        </button>
      </div>
    </>
  );
}
