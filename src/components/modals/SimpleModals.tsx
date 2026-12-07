'use client';

import React, { useState } from 'react';
import { GENDERS } from '@/lib/constants';
import { displayName } from '@/lib/client-utils';
import { FootwearModel, Gender } from '@/lib/types';

export function AddCategoryModal({
  saving,
  onClose,
  onSave,
}: {
  saving: boolean;
  onClose: () => void;
  onSave: (gender: Gender, name: string) => Promise<void>;
}) {
  const [gender, setGender] = useState<Gender>('Gents');
  const [name, setName] = useState('');

  return (
    <>
      <h3>Add category</h3>
      <div className="formgroup">
        <label>Department</label>
        <select
          className="field"
          value={gender}
          onChange={(e) => setGender(e.target.value as Gender)}
        >
          {GENDERS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>
      <div className="formgroup">
        <label>Category name</label>
        <input
          className="field"
          placeholder="e.g. Party Wear"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="modalactions">
        <button className="btn secondary" type="button" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button
          className="btn"
          type="button"
          disabled={saving}
          onClick={() => onSave(gender, name)}
        >
          {saving ? 'Adding…' : 'Add category'}
        </button>
      </div>
    </>
  );
}

export function AddBrandModal({
  saving,
  onClose,
  onSave,
}: {
  saving: boolean;
  onClose: () => void;
  onSave: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState('');

  return (
    <>
      <h3>Add brand</h3>
      <div className="formgroup">
        <label>Brand name</label>
        <input
          className="field"
          placeholder="e.g. Walkaroo"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="modalactions">
        <button className="btn secondary" type="button" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button className="btn" type="button" disabled={saving} onClick={() => onSave(name)}>
          {saving ? 'Adding…' : 'Add brand'}
        </button>
      </div>
    </>
  );
}

export function AddSizeModal({
  colourName,
  saving,
  onBack,
  onSave,
}: {
  colourName: string;
  saving: boolean;
  onBack: () => void;
  onSave: (size: string, qty: number, min: number) => Promise<void>;
}) {
  const [size, setSize] = useState('');
  const [qty, setQty] = useState('0');
  const [min, setMin] = useState('1');

  return (
    <>
      <h3>Add size · {colourName}</h3>
      <div className="formgroup">
        <label>Size</label>
        <input
          className="field"
          placeholder="e.g. 8"
          value={size}
          onChange={(e) => setSize(e.target.value)}
        />
      </div>
      <div className="formgrid">
        <div className="formgroup">
          <label>Opening stock (pairs)</label>
          <input
            className="field"
            type="number"
            min="0"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </div>
        <div className="formgroup">
          <label>Minimum stock</label>
          <input
            className="field"
            type="number"
            min="0"
            value={min}
            onChange={(e) => setMin(e.target.value)}
          />
        </div>
      </div>
      <div className="note">
        This adds the size to this colour only. You can add it to other colours separately if
        needed.
      </div>
      <div className="modalactions">
        <button className="btn secondary" type="button" onClick={onBack} disabled={saving}>
          Back
        </button>
        <button
          className="btn"
          type="button"
          disabled={saving}
          onClick={() =>
            onSave(size, Math.max(0, Number(qty) || 0), Math.max(0, Number(min) || 0))
          }
        >
          {saving ? 'Adding…' : 'Add size'}
        </button>
      </div>
    </>
  );
}

export function AddColourModal({
  model,
  saving,
  onClose,
  onSave,
}: {
  model: FootwearModel;
  saving: boolean;
  onClose: () => void;
  onSave: (name: string, qty: number, mrp: string) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState('0');
  const [mrp, setMrp] = useState(
    model.colours[0]?.mrp !== null && model.colours[0]?.mrp !== undefined
      ? String(model.colours[0].mrp)
      : ''
  );

  return (
    <>
      <h3>Add colour to {displayName(model)}</h3>
      <div className="formgroup">
        <label>Colour name</label>
        <input
          className="field"
          placeholder="e.g. Navy Blue"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="formgroup">
        <label>Opening quantity for each inherited size</label>
        <input
          className="field"
          type="number"
          min="0"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
        />
      </div>
      <div className="formgroup">
        <label>MRP (₹)</label>
        <input
          className="field"
          type="number"
          min="0"
          step="1"
          placeholder="e.g. 329"
          value={mrp}
          onChange={(e) => setMrp(e.target.value)}
        />
      </div>
      <div className="note">
        Sizes and minimum quantities will be copied from the first existing colour. MRP is copied as
        a starting value; you can change it for this colour.
      </div>
      <div className="modalactions">
        <button className="btn secondary" type="button" onClick={onClose} disabled={saving}>
          Cancel
        </button>
        <button
          className="btn"
          type="button"
          disabled={saving}
          onClick={() => onSave(name, Math.max(0, Number(qty) || 0), mrp)}
        >
          {saving ? 'Adding…' : 'Add colour'}
        </button>
      </div>
    </>
  );
}
