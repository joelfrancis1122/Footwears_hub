'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { GENDERS } from '@/lib/constants';
import { compressImage, displayName } from '@/lib/client-utils';
import { CategoriesMap, FootwearModel, Gender } from '@/lib/types';

interface EditModelModalProps {
  model: FootwearModel;
  categories: CategoriesMap;
  brands: string[];
  models: FootwearModel[];
  saving: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
  onPatchModel: (modelId: string, payload: Record<string, unknown>, successMsg?: string) => Promise<void>;
  onDeleteModel: (modelId: string) => Promise<void>;
  onOpenAddSize: (modelId: string, colourId: string) => void;
  onOpenAddColour: (modelId: string) => void;
}

export default function EditModelModal({
  model,
  categories,
  brands,
  models,
  saving,
  onClose,
  onToast,
  onPatchModel,
  onDeleteModel,
  onOpenAddSize,
  onOpenAddColour,
}: EditModelModalProps) {
  const [brand, setBrand] = useState(model.brand || '');
  const [article, setArticle] = useState(model.article);
  const [gender, setGender] = useState<Gender>(model.gender);
  const [category, setCategory] = useState(model.category);
  const [dirty, setDirty] = useState(false);

  const [mrpDrafts, setMrpDrafts] = useState<Record<string, string>>({});
  const [presetDrafts, setPresetDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const nextMrp: Record<string, string> = {};
    const nextPreset: Record<string, string> = {};
    for (const c of model.colours) {
      nextMrp[c.id] = c.mrp !== null && c.mrp !== undefined ? String(c.mrp) : '';
      for (const s of c.sizes) {
        nextPreset[s.id] = String(s.min);
      }
    }
    setMrpDrafts(nextMrp);
    setPresetDrafts(nextPreset);
  }, [model]);

  const allBrands = useMemo(() => {
    const set = new Set<string>([
      ...brands,
      ...models.map((m) => (m.brand || '').trim()).filter(Boolean),
    ]);
    if (brand && !Array.from(set).some((x) => x.toLowerCase() === brand.toLowerCase())) {
      set.add(brand);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [brands, models, brand]);

  const genderCats = categories[gender] || [];

  const handleBack = () => {
    if (dirty && !window.confirm('You have unsaved changes. Go back and discard those changes?')) {
      return;
    }
    onClose();
  };

  const handleGenderChange = (nextGender: Gender) => {
    setGender(nextGender);
    setDirty(true);
    const cats = categories[nextGender] || [];
    if (!cats.includes(category)) {
      setCategory(cats[0] || '');
    }
  };

  const handleSaveDetails = async () => {
    const trimmedArticle = article.trim();
    if (!trimmedArticle) {
      onToast('Enter an article number.');
      return;
    }
    await onPatchModel(
      model.id,
      {
        action: 'updateDetails',
        brand: brand.trim(),
        article: trimmedArticle,
        gender,
        category,
      },
      'Footwear details updated.'
    );
    setDirty(false);
    onClose();
  };

  const handleSaveMRP = async (colourId: string, colourName: string) => {
    const raw = (mrpDrafts[colourId] ?? '').trim();
    if (raw !== '' && (!Number.isFinite(Number(raw)) || Number(raw) < 0)) {
      onToast('Enter a valid MRP of 0 or more.');
      return;
    }
    const mrpVal = raw === '' ? null : Number(raw);
    await onPatchModel(
      model.id,
      { action: 'saveColourMRP', colourId, mrp: mrpVal },
      `${colourName} MRP updated to ${mrpVal !== null ? `₹${mrpVal.toLocaleString('en-IN')}` : 'MRP not set'}.`
    );
  };

  const handlePhotoChange = async (colourId: string, colourName: string, file?: File) => {
    if (!file) return;
    try {
      const image = await compressImage(file);
      await onPatchModel(
        model.id,
        { action: 'updateColourPhoto', colourId, image },
        `${colourName} photo replaced.`
      );
    } catch {
      onToast('Could not read this image. Try another photo.');
    }
  };

  const handleRemovePhoto = async (colourId: string, colourName: string) => {
    if (!window.confirm(`Remove the photo for ${colourName}?`)) return;
    await onPatchModel(
      model.id,
      { action: 'updateColourPhoto', colourId, image: '' },
      `${colourName} photo removed.`
    );
  };

  const handleSavePreset = async (
    colourId: string,
    colourName: string,
    sizeId: string,
    sizeLabel: string
  ) => {
    const n = Number(presetDrafts[sizeId]);
    if (!Number.isInteger(n) || n < 0) {
      onToast('Enter a whole number of 0 or more.');
      return;
    }
    await onPatchModel(
      model.id,
      { action: 'savePreset', colourId, sizeId, min: n },
      `Preset for size ${sizeLabel} (${colourName}) set to ${n} pair${n === 1 ? '' : 's'}.`
    );
  };

  const handleRemoveSize = async (
    colourId: string,
    colourName: string,
    sizeId: string,
    sizeLabel: string
  ) => {
    if (
      !window.confirm(
        `Remove size ${sizeLabel} from colour ${colourName}? Current stock will be removed from active inventory; history will be retained.`
      )
    ) {
      return;
    }
    await onPatchModel(
      model.id,
      { action: 'removeSize', colourId, sizeId },
      'Size removed from this colour.'
    );
  };

  const handleRemoveColour = async (colourId: string) => {
    const c = model.colours.find((x) => x.id === colourId);
    if (!c) return;
    if (model.colours.length <= 1) {
      onToast(
        'A model must have at least one colour. To remove the entire model, use "Remove this model".'
      );
      return;
    }
    const pairs = c.sizes.reduce((sum, s) => sum + (Number(s.qty) || 0), 0);
    const sizeCount = c.sizes.length;
    const message = `Remove the ${c.name} colour from ${displayName(model)} · ${
      model.brand || 'No brand'
    } · ${model.article}?\n\nThis will remove ${sizeCount} size entries and ${pairs} pairs from active inventory. Other colours will remain. Existing transaction history will be retained.`;
    if (!window.confirm(message)) return;
    await onPatchModel(
      model.id,
      { action: 'removeColour', colourId },
      `${c.name} colour removed. Other colours and transaction history retained.`
    );
  };

  const handleDeleteModel = async () => {
    if (
      !window.confirm(
        `Remove ${model.category} · ${model.brand} · ${model.article} from active inventory? Existing stock history will be retained.`
      )
    ) {
      return;
    }
    await onDeleteModel(model.id);
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <button className="btn secondary small" type="button" onClick={handleBack}>
          ← Back
        </button>
        <h3 style={{ margin: 0 }}>Edit footwear details</h3>
      </div>

      <div className="formgroup">
        <label>Brand</label>
        <select
          className="field"
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            setDirty(true);
          }}
        >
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
          value={article}
          onChange={(e) => {
            setArticle(e.target.value);
            setDirty(true);
          }}
        />
      </div>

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
          onChange={(e) => {
            setCategory(e.target.value);
            setDirty(true);
          }}
        >
          {genderCats.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
          {!genderCats.includes(category) && category && (
            <option value={category}>{category}</option>
          )}
        </select>
      </div>

      <div className="note">
        Each colour has its own photo. Replace or remove a photo independently without affecting
        other colours.
      </div>

      <h4 style={{ margin: '15px 0 6px' }}>Manage colours, photos and sizes</h4>

      {model.colours.map((c) => (
        <div key={c.id} className="panel" style={{ margin: '10px 0', padding: 10 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ fontWeight: 750 }}>{c.name}</div>
              {c.image ? <img className="productthumb" src={c.image} alt={c.name} /> : null}
            </div>
            <button
              className="btn red small"
              type="button"
              disabled={saving}
              onClick={() => handleRemoveColour(c.id)}
            >
              Remove this colour
            </button>
          </div>

          <div className="formgroup" style={{ marginTop: 8 }}>
            <label>Photo for {c.name}</label>
            <input
              className="field"
              type="file"
              accept="image/*"
              onChange={(e) => handlePhotoChange(c.id, c.name, e.target.files?.[0])}
            />
            <div className="photo-preview">
              {c.image ? (
                <>
                  <img src={c.image} alt={c.name} />
                  <button
                    className="btn red small"
                    type="button"
                    disabled={saving}
                    onClick={() => handleRemovePhoto(c.id, c.name)}
                  >
                    Remove photo
                  </button>
                </>
              ) : (
                <span className="note">No photo added.</span>
              )}
            </div>
          </div>

          <div className="formgroup" style={{ marginTop: 10 }}>
            <label>MRP (₹) for {c.name}</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                className="field"
                style={{ maxWidth: 150 }}
                type="number"
                min="0"
                step="1"
                placeholder="e.g. 329"
                value={mrpDrafts[c.id] ?? ''}
                onChange={(e) =>
                  setMrpDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                }
              />
              <button
                className="btn secondary small"
                type="button"
                disabled={saving}
                onClick={() => handleSaveMRP(c.id, c.name)}
              >
                Save MRP
              </button>
            </div>
            <div className="note">Update this colour’s MRP whenever the printed price changes.</div>
          </div>

          {c.sizes.map((s) => (
            <div
              key={s.id}
              className="sizeeditrow"
              style={{ alignItems: 'center', flexWrap: 'wrap' }}
            >
              <div style={{ flex: 1, minWidth: 125 }}>
                <div>
                  <strong>Size {s.size}</strong> · {s.qty} pairs
                </div>
                <label className="note" htmlFor={`preset_${s.id}`}>
                  Preset / minimum pairs
                </label>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
                  <input
                    className="field"
                    style={{ maxWidth: 92, padding: '7px 8px' }}
                    id={`preset_${s.id}`}
                    type="number"
                    min="0"
                    step="1"
                    value={presetDrafts[s.id] ?? String(s.min)}
                    onChange={(e) => {
                      setPresetDrafts((prev) => ({ ...prev, [s.id]: e.target.value }));
                      setDirty(true);
                    }}
                  />
                  <button
                    className="btn secondary small"
                    type="button"
                    disabled={saving}
                    onClick={() => handleSavePreset(c.id, c.name, s.id, s.size)}
                  >
                    Save preset
                  </button>
                </div>
              </div>
              <button
                className="btn red small"
                type="button"
                disabled={saving}
                onClick={() => handleRemoveSize(c.id, c.name, s.id, s.size)}
              >
                Remove size
              </button>
            </div>
          ))}

          <button
            className="btn secondary small"
            type="button"
            style={{ marginTop: 9, width: '100%' }}
            onClick={() => onOpenAddSize(model.id, c.id)}
          >
            ＋ Add size to {c.name}
          </button>
        </div>
      ))}

      <div className="modalactions">
        <button className="btn secondary" type="button" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button className="btn" type="button" onClick={handleSaveDetails} disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>

      <div style={{ marginTop: 10 }}>
        <button
          className="btn secondary"
          type="button"
          style={{ width: '100%' }}
          onClick={() => onOpenAddColour(model.id)}
        >
          ＋ Add colour variant
        </button>
      </div>

      <div className="dangerzone">
        <strong>Remove this model</strong>
        <p className="note">
          This removes the model and its current stock from active inventory. Existing transaction
          history is retained.
        </p>
        <button
          className="btn red"
          type="button"
          style={{ width: '100%' }}
          disabled={saving}
          onClick={handleDeleteModel}
        >
          Remove model from inventory
        </button>
      </div>
    </>
  );
}
