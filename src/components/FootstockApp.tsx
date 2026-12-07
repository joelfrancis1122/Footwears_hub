'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatMRP, GENDERS, INITIAL_CATEGORIES } from '@/lib/constants';
import {
  apiRequest,
  displayName,
  downloadCsv,
  flattenVariants,
  toCsv,
  variantStatus,
} from '@/lib/client-utils';
import {
  CategoriesMap,
  FootstockDatabase,
  FootwearModel,
  Gender,
  StockHistoryEntry,
} from '@/lib/types';
import AddModelModal from './modals/AddModelModal';
import AdjustStockModal from './modals/AdjustStockModal';
import EditModelModal from './modals/EditModelModal';
import {
  AddBrandModal,
  AddCategoryModal,
  AddColourModal,
  AddSizeModal,
} from './modals/SimpleModals';

type PageId = 'dashboard' | 'inventory' | 'restock' | 'categories' | 'brands' | 'history';

type ModalState =
  | { type: 'none' }
  | { type: 'addModel' }
  | { type: 'editModel'; modelId: string }
  | { type: 'adjust'; modelId?: string; colourId?: string; mode?: '' | 'in' | 'out' }
  | { type: 'addCategory' }
  | { type: 'addBrand' }
  | { type: 'addSize'; modelId: string; colourId: string }
  | { type: 'addColour'; modelId: string };

export default function FootstockApp() {
  const [db, setDb] = useState<FootstockDatabase>({
    categories: INITIAL_CATEGORIES,
    brands: [],
    models: [],
    history: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [hasLegacyLocalData, setHasLegacyLocalData] = useState(false);

  const [page, setPage] = useState<PageId>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const [photoViewer, setPhotoViewer] = useState<{
    src: string;
    alt: string;
    caption: string;
  } | null>(null);

  // Inventory filters
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState<'All' | Gender>('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [brandFilter, setBrandFilter] = useState('All');
  const [colourFilter, setColourFilter] = useState('All');
  const [sizeFilter, setSizeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Low' | 'Out'>('All');

  // Restock filters
  const [restockGender, setRestockGender] = useState<'All' | Gender>('All');
  const [restockCategory, setRestockCategory] = useState('All');
  const [restockBrand, setRestockBrand] = useState('All');
  const [restockStatus, setRestockStatus] = useState<'All' | 'Low' | 'Out'>('All');

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 2600);
  }, []);

  const applyTheme = useCallback((next: 'light' | 'dark') => {
    setTheme(next);
    const dark = next === 'dark';
    document.body.classList.toggle('dark', dark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#111d2d' : '#172b4d');
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('footstock_theme', next);
    } catch {
      // ignore storage errors
    }
    applyTheme(next);
  };

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('footstock_theme');
      applyTheme(savedTheme === 'dark' ? 'dark' : 'light');
      const legacy = localStorage.getItem('footstock_v1');
      if (legacy) {
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed?.models) && parsed.models.length > 0) {
          setHasLegacyLocalData(true);
        }
      }
    } catch {
      applyTheme('light');
    }
  }, [applyTheme]);

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setDbError(null);
    try {
      const data = await apiRequest<FootstockDatabase>('/api/inventory');
      setDb(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to connect to MongoDB';
      setDbError(msg);
      toast(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPhotoViewer(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  const go = (nextPage: PageId) => {
    setPage(nextPage);
    window.scrollTo(0, 0);
  };

  const allVariants = useMemo(() => flattenVariants(db.models), [db.models]);

  const dashboardStats = useMemo(() => {
    const total = allVariants.reduce((a, v) => a + v.s.qty, 0);
    const low = allVariants.filter((v) => v.s.qty > 0 && v.s.qty < v.s.min).length;
    const out = allVariants.filter((v) => v.s.qty === 0).length;
    const needs = allVariants.filter((v) => v.s.qty === 0 || v.s.qty < v.s.min).slice(0, 6);
    return { total, modelsCount: db.models.length, low, out, needs };
  }, [allVariants, db.models.length]);

  const allBrandsSorted = useMemo(() => {
    return Array.from(
      new Set([
        ...(db.brands || []),
        ...db.models.map((m) => (m.brand || '').trim()).filter(Boolean),
      ])
    ).sort((a, b) => a.localeCompare(b));
  }, [db.brands, db.models]);

  // Inventory filter dropdown options
  const inventoryCatOptions = useMemo(() => {
    return genderFilter === 'All'
      ? Array.from(new Set(Object.values(db.categories).flat()))
      : [...(db.categories[genderFilter] || [])];
  }, [db.categories, genderFilter]);

  const inventoryColourOptions = useMemo(() => {
    const relevant = db.models.filter((m) => genderFilter === 'All' || m.gender === genderFilter);
    return Array.from(
      new Set(relevant.flatMap((m) => m.colours.map((c) => (c.name || '').trim()).filter(Boolean)))
    ).sort((a, b) => a.localeCompare(b));
  }, [db.models, genderFilter]);

  const inventorySizeOptions = useMemo(() => {
    const relevant = db.models.filter((m) => genderFilter === 'All' || m.gender === genderFilter);
    return Array.from(
      new Set(relevant.flatMap((m) => m.colours.flatMap((c) => c.sizes.map((s) => String(s.size)))))
    ).sort((a, b) => {
      const na = Number(a);
      const nb = Number(b);
      return Number.isFinite(na) && Number.isFinite(nb)
        ? na - nb
        : a.localeCompare(b, undefined, { numeric: true });
    });
  }, [db.models, genderFilter]);

  const handleGenderFilterChange = (next: 'All' | Gender) => {
    setGenderFilter(next);
    const nextCats =
      next === 'All'
        ? Array.from(new Set(Object.values(db.categories).flat()))
        : [...(db.categories[next] || [])];
    if (!nextCats.includes(categoryFilter)) setCategoryFilter('All');
    setColourFilter('All');
    setSizeFilter('All');
  };

  const filteredInventory = useMemo(() => {
    const q = search.toLowerCase();
    return db.models
      .filter(
        (m) =>
          (genderFilter === 'All' || m.gender === genderFilter) &&
          (categoryFilter === 'All' || m.category === categoryFilter) &&
          (brandFilter === 'All' || (m.brand || '') === brandFilter) &&
          (sizeFilter === 'All' ||
            m.colours.some((c) =>
              c.sizes.some((s) => String(s.size) === sizeFilter && s.qty > 0)
            )) &&
          (colourFilter === 'All' ||
            m.colours.some((c) => (c.name || '').toLowerCase() === colourFilter.toLowerCase())) &&
          [m.brand, m.article, m.category, m.gender].join(' ').toLowerCase().includes(q)
      )
      .map((m) => {
        const visibleColours = m.colours
          .map((c) => {
            if (
              colourFilter !== 'All' &&
              (c.name || '').toLowerCase() !== colourFilter.toLowerCase()
            ) {
              return null;
            }
            const visibleSizes = c.sizes.filter((s) => {
              if (sizeFilter !== 'All' && (String(s.size) !== sizeFilter || s.qty <= 0)) {
                return false;
              }
              const st = variantStatus(s);
              return (
                statusFilter === 'All' ||
                (statusFilter === 'Low' && st === 'Low') ||
                (statusFilter === 'Out' && st === 'Out')
              );
            });
            if (!visibleSizes.length) return null;
            return { colour: c, sizes: visibleSizes };
          })
          .filter(Boolean) as Array<{ colour: FootwearModel['colours'][number]; sizes: FootwearModel['colours'][number]['sizes'] }>;
        if (!visibleColours.length) return null;
        return { model: m, visibleColours };
      })
      .filter(Boolean) as Array<{
      model: FootwearModel;
      visibleColours: Array<{
        colour: FootwearModel['colours'][number];
        sizes: FootwearModel['colours'][number]['sizes'];
      }>;
    }>;
  }, [
    db.models,
    search,
    genderFilter,
    categoryFilter,
    brandFilter,
    colourFilter,
    sizeFilter,
    statusFilter,
  ]);

  // Restock computed lists
  const restockCatOptions = useMemo(() => {
    return restockGender === 'All'
      ? Array.from(new Set(Object.values(db.categories).flat()))
      : [...(db.categories[restockGender] || [])];
  }, [db.categories, restockGender]);

  const restockBrandOptions = useMemo(() => {
    return Array.from(
      new Set(db.models.map((m) => (m.brand || '').trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
  }, [db.models]);

  const restockStats = useMemo(() => {
    const scoped = allVariants.filter(
      (v) =>
        (restockGender === 'All' || v.m.gender === restockGender) &&
        (restockCategory === 'All' || v.m.category === restockCategory) &&
        (restockBrand === 'All' || (v.m.brand || '') === restockBrand)
    );
    const all = scoped.filter((v) => v.s.qty === 0 || v.s.qty < v.s.min);
    const low = all.filter((v) => v.s.qty > 0);
    const out = all.filter((v) => v.s.qty === 0);
    const needs = all.filter(
      (v) =>
        restockStatus === 'All' ||
        (restockStatus === 'Low' && v.s.qty > 0) ||
        (restockStatus === 'Out' && v.s.qty === 0)
    );
    return { all, lowCount: low.length, outCount: out.length, needs };
  }, [allVariants, restockGender, restockCategory, restockBrand, restockStatus]);

  // API Mutations
  const handleCreateModel = async (payload: {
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
  }) => {
    setSaving(true);
    try {
      const res = await apiRequest<{ model: FootwearModel; brands: string[] }>('/api/models', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setDb((prev) => ({
        ...prev,
        models: [...prev.models, res.model],
        brands: res.brands,
      }));
      setModal({ type: 'none' });
      go('inventory');
      toast('Footwear added with individual opening stock and presets for every colour and size.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to save model');
    } finally {
      setSaving(false);
    }
  };

  const handlePatchModel = async (
    modelId: string,
    payload: Record<string, unknown>,
    successMsg?: string
  ) => {
    setSaving(true);
    try {
      const res = await apiRequest<{
        model: FootwearModel;
        addedHistory?: StockHistoryEntry[];
        brands?: string[];
      }>(`/api/models/${encodeURIComponent(modelId)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setDb((prev) => ({
        ...prev,
        models: prev.models.map((m) => (m.id === modelId ? res.model : m)),
        brands: res.brands ?? prev.brands,
        history: res.addedHistory?.length
          ? [...res.addedHistory, ...prev.history]
          : prev.history,
      }));
      if (successMsg) toast(successMsg);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to update model');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteModel = async (modelId: string) => {
    setSaving(true);
    try {
      const res = await apiRequest<{
        ok: boolean;
        deletedId: string;
        addedHistory?: StockHistoryEntry[];
      }>(`/api/models/${encodeURIComponent(modelId)}`, { method: 'DELETE' });
      setDb((prev) => ({
        ...prev,
        models: prev.models.filter((m) => m.id !== modelId),
        history: res.addedHistory?.length
          ? [...res.addedHistory, ...prev.history]
          : prev.history,
      }));
      setModal({ type: 'none' });
      toast('Model removed. Transaction history preserved.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to remove model');
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustStock = async (payload: {
    modelId: string;
    colourId: string;
    sizeId: string;
    mode: 'in' | 'out' | 'set';
    qty: number;
    reason?: string;
  }) => {
    setSaving(true);
    try {
      const res = await apiRequest<{
        model: FootwearModel;
        historyEntry: StockHistoryEntry;
      }>('/api/stock/adjust', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setDb((prev) => ({
        ...prev,
        models: prev.models.map((m) => (m.id === payload.modelId ? res.model : m)),
        history: [res.historyEntry, ...prev.history],
      }));
      setModal({ type: 'none' });
      toast('Stock updated successfully.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to adjust stock');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickChangeQty = async (
    mid: string,
    cid: string,
    sid: string,
    delta: number
  ) => {
    const m = db.models.find((x) => x.id === mid);
    const c = m?.colours.find((x) => x.id === cid);
    const s = c?.sizes.find((x) => x.id === sid);
    if (!m || !c || !s) return;

    if (delta < 0 && s.qty < 1) {
      toast('No stock available to sell.');
      return;
    }
    const action = delta > 0 ? 'Stock increase' : 'Stock decrease';
    const message = `${action}: Article ${m.article}, ${c.name}, Size ${s.size}. ${
      delta > 0 ? 'Increase' : 'Decrease'
    } stock by 1 pair. Are you sure?`;
    if (!window.confirm(message)) return;

    const reason = delta > 0 ? 'Stock received' : 'Sale';
    setSaving(true);
    try {
      const res = await apiRequest<{
        model: FootwearModel;
        historyEntry: StockHistoryEntry;
      }>('/api/stock/adjust', {
        method: 'POST',
        body: JSON.stringify({
          modelId: mid,
          colourId: cid,
          sizeId: sid,
          mode: delta > 0 ? 'in' : 'out',
          qty: 1,
          reason,
        }),
      });
      setDb((prev) => ({
        ...prev,
        models: prev.models.map((x) => (x.id === mid ? res.model : x)),
        history: [res.historyEntry, ...prev.history],
      }));
      toast(`${reason} recorded.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to update stock');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickEditMinimum = async (mid: string, cid: string, sid: string) => {
    const m = db.models.find((x) => x.id === mid);
    const c = m?.colours.find((x) => x.id === cid);
    const s = c?.sizes.find((x) => x.id === sid);
    if (!m || !c || !s) return;

    const v = window.prompt(
      `Set minimum stock for ${displayName(m)}, ${c.name}, size ${s.size}:`,
      String(s.min)
    );
    if (v === null) return;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0) {
      toast('Enter a valid whole number.');
      return;
    }
    await handlePatchModel(
      mid,
      { action: 'savePreset', colourId: cid, sizeId: sid, min: n },
      'Minimum stock updated.'
    );
  };

  const handleAddCategory = async (gender: Gender, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast('Enter a category name.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<{ categories: CategoriesMap }>('/api/categories', {
        method: 'POST',
        body: JSON.stringify({ gender, name: trimmed }),
      });
      setDb((prev) => ({ ...prev, categories: res.categories }));
      setModal({ type: 'none' });
      toast('Category added.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to add category');
    } finally {
      setSaving(false);
    }
  };

  const handleRenameCategory = async (gender: Gender, index: number) => {
    const oldName = db.categories[gender]?.[index];
    if (!oldName) return;
    const next = window.prompt('Rename category:', oldName);
    if (!next || !next.trim()) return;
    const trimmed = next.trim();

    setSaving(true);
    try {
      const res = await apiRequest<{ categories: CategoriesMap }>('/api/categories', {
        method: 'PATCH',
        body: JSON.stringify({ gender, index, newName: trimmed }),
      });
      setDb((prev) => ({
        ...prev,
        categories: res.categories,
        models: prev.models.map((m) =>
          m.gender === gender && m.category === oldName
            ? { ...m, category: trimmed, model: trimmed }
            : m
        ),
      }));
      toast('Category renamed.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to rename category');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveCategory = async (gender: Gender, index: number) => {
    const oldName = db.categories[gender]?.[index];
    if (!oldName) return;
    const used = db.models.some((m) => m.gender === gender && m.category === oldName);
    const confirmed = window.confirm(
      used
        ? `This category has footwear models. Remove it from the category list? Existing models will be preserved as records.`
        : `Remove ${oldName}?`
    );
    if (!confirmed) return;

    setSaving(true);
    try {
      const res = await apiRequest<{ categories: CategoriesMap; archivedName: string }>(
        '/api/categories',
        {
          method: 'DELETE',
          body: JSON.stringify({ gender, index }),
        }
      );
      setDb((prev) => ({
        ...prev,
        categories: res.categories,
        models: used
          ? prev.models.map((m) =>
              m.gender === gender && m.category === oldName
                ? { ...m, category: res.archivedName, model: res.archivedName }
                : m
            )
          : prev.models,
      }));
      toast('Category removed; existing stock records preserved.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to remove category');
    } finally {
      setSaving(false);
    }
  };

  const handleAddBrand = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast('Enter a brand name.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<{ brands: string[] }>('/api/brands', {
        method: 'POST',
        body: JSON.stringify({ name: trimmed }),
      });
      setDb((prev) => ({ ...prev, brands: res.brands }));
      setModal({ type: 'none' });
      toast('Brand added.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to add brand');
    } finally {
      setSaving(false);
    }
  };

  const handleRenameBrand = async (oldName: string) => {
    const next = window.prompt('Rename brand:', oldName);
    if (!next || !next.trim()) return;
    const trimmed = next.trim();

    setSaving(true);
    try {
      const res = await apiRequest<{ brands: string[] }>('/api/brands', {
        method: 'PATCH',
        body: JSON.stringify({ oldName, newName: trimmed }),
      });
      setDb((prev) => ({
        ...prev,
        brands: res.brands,
        models: prev.models.map((m) =>
          (m.brand || '').toLowerCase() === oldName.toLowerCase()
            ? { ...m, brand: trimmed }
            : m
        ),
      }));
      toast('Brand renamed in all matching footwear records.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to rename brand');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveBrand = async (name: string) => {
    const used = db.models.some((m) => (m.brand || '').toLowerCase() === name.toLowerCase());
    if (used) {
      toast(
        'This brand is used by footwear. Rename it instead, or edit those models before removing it.'
      );
      return;
    }
    if (!window.confirm(`Remove ${name} from your brand list?`)) return;

    setSaving(true);
    try {
      const res = await apiRequest<{ brands: string[] }>('/api/brands', {
        method: 'DELETE',
        body: JSON.stringify({ name }),
      });
      setDb((prev) => ({ ...prev, brands: res.brands }));
      toast('Brand removed.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to remove brand');
    } finally {
      setSaving(false);
    }
  };

  const handleImportLegacyLocal = async () => {
    try {
      const raw = localStorage.getItem('footstock_v1');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      setSaving(true);
      const snapshot = await apiRequest<FootstockDatabase>('/api/import', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      setDb(snapshot);
      setHasLegacyLocalData(false);
      toast('Local browser inventory imported into MongoDB.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setSaving(false);
    }
  };

  const exportRestockCsv = () => {
    const rows = [
      [
        'Gender',
        'Category',
        'Brand',
        'Article',
        'Colour',
        'Size',
        'Current pairs',
        'Minimum pairs',
        'Purchase pairs',
      ],
      ...restockStats.all.map((v) => [
        v.m.gender,
        v.m.category,
        v.m.brand,
        v.m.article,
        v.c.name,
        v.s.size,
        v.s.qty,
        v.s.min,
        v.s.min - v.s.qty,
      ]),
    ];
    downloadCsv('footstock-restock.csv', toCsv(rows));
  };

  const exportHistoryCsv = () => {
    downloadCsv(
      'footstock-history.csv',
      toCsv([
        ['Date', 'Model', 'Article', 'Colour', 'Size', 'Quantity change', 'Reason'],
        ...db.history.map((h) => [h.date, h.model, h.article, h.colour, h.size, h.qty, h.reason]),
      ])
    );
  };

  const syncLabel = loading
    ? 'LOADING DB…'
    : dbError
    ? 'DB OFFLINE'
    : saving
    ? 'SAVING…'
    : 'MONGODB SYNC';

  const syncDotClass = dbError ? 'sync-dot error' : saving || loading ? 'sync-dot saving' : 'sync-dot';

  return (
    <div className="app">
      <header className="top">
        <div className="toprow">
          <div className="brand">
            <div className="logo">👟</div>
            <div>
              FOOTSTOCK
              <div className="sub">Footwear inventory management</div>
            </div>
          </div>
          <div className="demo">
            <span className={syncDotClass} />
            {syncLabel}
          </div>
        </div>
        <div className="welcome">
          Shop overview
          <small>Know exactly what is available and what needs restocking.</small>
        </div>
      </header>

      <nav className="bottomnav">
        <button
          className={`navbtn ${page === 'dashboard' ? 'active' : ''}`}
          onClick={() => go('dashboard')}
        >
          <span>▦</span>Dashboard
        </button>
        <button
          className={`navbtn ${page === 'inventory' ? 'active' : ''}`}
          onClick={() => go('inventory')}
        >
          <span>◫</span>Inventory
        </button>
        <button
          className={`navbtn ${page === 'restock' ? 'active' : ''}`}
          onClick={() => go('restock')}
        >
          <span>↗</span>Restock
        </button>
        <button
          className={`navbtn ${page === 'categories' ? 'active' : ''}`}
          onClick={() => go('categories')}
        >
          <span>☷</span>Categories
        </button>
        <button
          className={`navbtn ${page === 'brands' ? 'active' : ''}`}
          onClick={() => go('brands')}
        >
          <span>🏷</span>Brands
        </button>
        <button
          className={`navbtn ${page === 'history' ? 'active' : ''}`}
          onClick={() => go('history')}
        >
          <span>◷</span>History
        </button>
      </nav>

      <main className="wrap">
        {dbError && (
          <div className="panel" style={{ marginBottom: 14, borderColor: 'var(--red)' }}>
            <strong>MongoDB connection error:</strong> {dbError}
            <div style={{ marginTop: 8 }}>
              <button className="btn secondary small" onClick={loadInventory}>
                Retry connection
              </button>
            </div>
          </div>
        )}

        {hasLegacyLocalData && (
          <div className="panel" style={{ marginBottom: 14 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <strong>Local browser inventory detected</strong>
                <div className="note">
                  Import your saved demo data from this browser into MongoDB.
                </div>
              </div>
              <button
                className="btn small"
                disabled={saving}
                onClick={handleImportLegacyLocal}
              >
                Import to MongoDB
              </button>
            </div>
          </div>
        )}

        {/* DASHBOARD */}
        {page === 'dashboard' && (
          <section className="page active">
            <div className="stats">
              <div className="stat">
                <div className="label">Total pairs in stock</div>
                <strong>{dashboardStats.total}</strong>
                <div className="hint">Across all colours and sizes</div>
              </div>
              <div className="stat">
                <div className="label">Models</div>
                <strong>{dashboardStats.modelsCount}</strong>
                <div className="hint">Separate department entries</div>
              </div>
              <div className="stat">
                <div className="label">Low-stock variants</div>
                <strong>{dashboardStats.low}</strong>
                <div className="hint">Below your preset minimum</div>
              </div>
              <div className="stat">
                <div className="label">Out of stock</div>
                <strong>{dashboardStats.out}</strong>
                <div className="hint">Need replenishment</div>
              </div>
            </div>

            <div className="sectionhead">
              <h2>Quick actions</h2>
            </div>
            <div className="panel quick-actions-panel">
              <div className="quick-action-grid">
                <button className="btn" onClick={() => setModal({ type: 'addModel' })}>
                  ＋ Add footwear model
                </button>
                <button
                  className="btn secondary"
                  onClick={() => setModal({ type: 'addCategory' })}
                >
                  ＋ Add category
                </button>
                <button
                  className="btn stock-in-action"
                  onClick={() => setModal({ type: 'adjust', mode: 'in' })}
                >
                  ＋ Stock in
                </button>
                <button
                  className="btn stock-out-action"
                  onClick={() => setModal({ type: 'adjust', mode: 'out' })}
                >
                  − Stock out
                </button>
                <button
                  className="btn secondary theme-action"
                  type="button"
                  aria-pressed={theme === 'dark'}
                  onClick={toggleTheme}
                >
                  {theme === 'dark' ? '☀️ Light theme' : '🌙 Dark theme'}
                </button>
              </div>
            </div>

            <div className="sectionhead">
              <h2>Needs attention</h2>
              <button className="btn secondary small" onClick={() => go('restock')}>
                View restock list →
              </button>
            </div>
            <div className="panel">
              {loading ? (
                <div className="empty">Loading inventory from MongoDB…</div>
              ) : dashboardStats.needs.length ? (
                dashboardStats.needs.map((v) => (
                  <div key={`${v.m.id}_${v.c.id}_${v.s.id}`} className="alertrow">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      {v.c.image ? (
                        <img className="productthumb" src={v.c.image} alt={v.c.name} />
                      ) : null}
                      <div>
                        <div className="name">
                          {displayName(v.m)} · {v.c.name}
                        </div>
                        <div className="meta">
                          {v.m.gender} · {v.m.brand} · {v.m.article} · Size {v.s.size} · {v.s.qty}{' '}
                          pairs
                        </div>
                      </div>
                    </div>
                    <span className={`pill ${v.s.qty === 0 ? 'out' : 'low'}`}>
                      {v.s.qty === 0 ? 'Out of stock' : 'Low stock'}
                    </span>
                  </div>
                ))
              ) : (
                <div className="empty">
                  ✓ All size and colour variants are above their minimum stock levels.
                </div>
              )}
            </div>
            <p className="note">
              Connected to MongoDB (`footwear_db`) via Next.js serverless API routes. All inventory
              changes are saved directly to the database.
            </p>
          </section>
        )}

        {/* INVENTORY */}
        {page === 'inventory' && (
          <section className="page active">
            <div className="sectionhead">
              <h2>Footwear inventory</h2>
              <button className="btn small" onClick={() => setModal({ type: 'addModel' })}>
                ＋ Add model
              </button>
            </div>

            <div className="toolbar">
              <input
                className="field search"
                placeholder="Search brand, article…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                className="field filterselect"
                value={genderFilter}
                onChange={(e) => handleGenderFilterChange(e.target.value as 'All' | Gender)}
              >
                <option value="All">All departments</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <select
                className="field filterselect"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="All">All categories</option>
                {inventoryCatOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                className="field filterselect"
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
              >
                <option value="All">All brands</option>
                {allBrandsSorted.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <select
                className="field filterselect"
                value={colourFilter}
                onChange={(e) => setColourFilter(e.target.value)}
              >
                <option value="All">All colours</option>
                {inventoryColourOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                className="field filterselect"
                value={sizeFilter}
                onChange={(e) => setSizeFilter(e.target.value)}
              >
                <option value="All">All sizes</option>
                {inventorySizeOptions.map((s) => (
                  <option key={s} value={s}>
                    Size {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="filters">
              {(['All', 'Low', 'Out'] as const).map((f) => (
                <button
                  key={f}
                  className={`chip ${statusFilter === f ? 'active' : ''}`}
                  onClick={() => setStatusFilter(f)}
                >
                  {f === 'All' ? 'All stock' : f === 'Low' ? 'Low stock' : 'Out of stock'}
                </button>
              ))}
            </div>

            <div className="productgrid" style={{ marginTop: 12 }}>
              {filteredInventory.length ? (
                filteredInventory.map(({ model: m, visibleColours }) => (
                  <article key={m.id} className="product">
                    <div className="producthead">
                      <div>
                        <div className="producttitle">{displayName(m)}</div>
                        <div className="meta">
                          {m.gender} · {m.brand} · Article {m.article}
                        </div>
                      </div>
                      <button
                        className="btn secondary small"
                        onClick={() => setModal({ type: 'editModel', modelId: m.id })}
                      >
                        Edit
                      </button>
                    </div>
                    {visibleColours.map(({ colour: c, sizes }) => (
                      <div key={c.id} className="variant">
                        <div className="varianttop">
                          <div
                            style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}
                          >
                            {c.image ? (
                              <img
                                className="productthumb inventory-photo"
                                src={c.image}
                                alt={`${c.name} footwear photo`}
                                role="button"
                                tabIndex={0}
                                title="Tap to view full photo"
                                onClick={() =>
                                  setPhotoViewer({
                                    src: c.image,
                                    alt: `${displayName(m)} · ${c.name} footwear photo`,
                                    caption: `${displayName(m)} · ${c.name} · ${m.brand} · Article ${m.article}`,
                                  })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setPhotoViewer({
                                      src: c.image,
                                      alt: `${displayName(m)} · ${c.name} footwear photo`,
                                      caption: `${displayName(m)} · ${c.name} · ${m.brand} · Article ${m.article}`,
                                    });
                                  }
                                }}
                              />
                            ) : (
                              <div
                                className="productthumb"
                                style={{
                                  display: 'grid',
                                  placeItems: 'center',
                                  color: 'var(--muted)',
                                }}
                              >
                                👟
                              </div>
                            )}
                            <div>
                              <div className="colour">
                                <i
                                  className="dot"
                                  style={{ background: c.hex || '#a0a0a0' }}
                                />
                                {c.name} <strong className="colour-article">· {m.article}</strong>
                              </div>
                              <div className="note">
                                {c.image ? 'Colour photo added' : 'No colour photo'}
                              </div>
                              <div className="mrp-label">
                                {c.mrp !== undefined && c.mrp !== null
                                  ? `MRP: ${formatMRP(c.mrp)}`
                                  : 'MRP not set'}
                              </div>
                            </div>
                          </div>
                          <button
                            className="btn secondary small"
                            onClick={() =>
                              setModal({
                                type: 'adjust',
                                modelId: m.id,
                                colourId: c.id,
                              })
                            }
                          >
                            Stock in / out
                          </button>
                        </div>

                        <div className="sizes">
                          {sizes.map((s) => (
                            <div key={s.id} className="sizebox">
                              <div className="sz">Size {s.size}</div>
                              <b>{s.qty}</b>
                              <small>
                                {s.qty === 0 ? 'Out' : s.qty < s.min ? `Min ${s.min}` : 'pairs'}
                              </small>
                              <div className="sizeactions">
                                <button
                                  className="roundbtn"
                                  disabled={saving}
                                  onClick={() => handleQuickChangeQty(m.id, c.id, s.id, -1)}
                                >
                                  −
                                </button>
                                <button
                                  className="roundbtn plus"
                                  disabled={saving}
                                  onClick={() => handleQuickChangeQty(m.id, c.id, s.id, 1)}
                                >
                                  +
                                </button>
                                <button
                                  className="roundbtn"
                                  title="Set minimum"
                                  disabled={saving}
                                  onClick={() => handleQuickEditMinimum(m.id, c.id, s.id)}
                                >
                                  M
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </article>
                ))
              ) : (
                <div className="panel empty" style={{ gridColumn: '1/-1' }}>
                  No footwear found. Try another department or category, or add a model.
                </div>
              )}
            </div>
          </section>
        )}

        {/* RESTOCK */}
        {page === 'restock' && (
          <section className="page active">
            <div className="sectionhead">
              <h2>Purchase planner</h2>
              <button className="btn secondary small" onClick={exportRestockCsv}>
                Export CSV
              </button>
            </div>
            <p className="note">
              Low-stock and out-of-stock sizes are both listed. Purchase quantity brings each size
              and colour back up to its preset minimum.
            </p>
            <div className="stats" style={{ margin: '12px 0' }}>
              <div className="stat">
                <div className="label">Low-stock sizes</div>
                <strong>{restockStats.lowCount}</strong>
              </div>
              <div className="stat">
                <div className="label">Out-of-stock sizes</div>
                <strong>{restockStats.outCount}</strong>
              </div>
            </div>

            <div className="toolbar" style={{ margin: '12px 0' }}>
              <select
                className="field filterselect"
                value={restockGender}
                onChange={(e) => {
                  const next = e.target.value as 'All' | Gender;
                  setRestockGender(next);
                  setRestockCategory('All');
                }}
              >
                <option value="All">All departments</option>
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <select
                className="field filterselect"
                value={restockCategory}
                onChange={(e) => setRestockCategory(e.target.value)}
              >
                <option value="All">All categories</option>
                {restockCatOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                className="field filterselect"
                value={restockBrand}
                onChange={(e) => setRestockBrand(e.target.value)}
              >
                <option value="All">All brands</option>
                {restockBrandOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="restockfilters">
              {(['All', 'Low', 'Out'] as const).map((f) => (
                <button
                  key={f}
                  className={`chip ${restockStatus === f ? 'active' : ''}`}
                  onClick={() => setRestockStatus(f)}
                >
                  {f === 'All' ? 'All items' : f === 'Low' ? 'Low stock' : 'Out of stock'}
                </button>
              ))}
            </div>

            <div className="panel">
              {restockStats.needs.length ? (
                restockStats.needs.map((v) => (
                  <div key={`${v.m.id}_${v.c.id}_${v.s.id}`} className="alertrow">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      {v.c.image ? (
                        <img className="productthumb" src={v.c.image} alt={v.c.name} />
                      ) : (
                        <div
                          className="productthumb"
                          style={{
                            display: 'grid',
                            placeItems: 'center',
                            color: 'var(--muted)',
                          }}
                        >
                          👟
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div className="name">
                          {displayName(v.m)} · {v.c.name}
                        </div>
                        <div className="meta">
                          {v.m.gender} · {v.m.category} · {v.m.brand || 'No brand'} · {v.m.article}
                        </div>
                        <div className="meta">
                          Size {v.s.size} · Current: {v.s.qty} · Preset: {v.s.min}
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <span className={`pill ${v.s.qty === 0 ? 'out' : 'low'}`}>
                        {v.s.qty === 0 ? 'Out of stock' : 'Low stock'}
                      </span>
                      <div style={{ fontWeight: 750, marginTop: 5 }}>
                        Buy {Math.max(0, v.s.min - v.s.qty)}
                      </div>
                      <div className="meta">pairs</div>
                      <button
                        className="btn secondary small"
                        style={{ marginTop: 5 }}
                        onClick={() => handleQuickEditMinimum(v.m.id, v.c.id, v.s.id)}
                      >
                        Set preset
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty">✓ No purchases required for this filter.</div>
              )}
            </div>
          </section>
        )}

        {/* CATEGORIES */}
        {page === 'categories' && (
          <section className="page active">
            <div className="sectionhead">
              <h2>Manage categories</h2>
              <button className="btn small" onClick={() => setModal({ type: 'addCategory' })}>
                ＋ Add
              </button>
            </div>
            <p className="note">
              Categories are separated by department. Existing models are preserved if you archive
              a category.
            </p>
            <div className="panel">
              {GENDERS.map((g) => {
                const arr = db.categories[g] || [];
                return (
                  <div key={g} className="catgroup">
                    <h3>
                      {g} · {arr.length} categories
                    </h3>
                    {arr.map((name, i) => (
                      <div key={`${g}_${name}_${i}`} className="catitem">
                        <span>{name}</span>
                        <span>
                          <button
                            className="btn ghost small"
                            onClick={() => handleRenameCategory(g, i)}
                          >
                            Rename
                          </button>
                          <button
                            className="btn ghost small"
                            style={{ color: 'var(--red)' }}
                            onClick={() => handleRemoveCategory(g, i)}
                          >
                            Remove
                          </button>
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* BRANDS */}
        {page === 'brands' && (
          <section className="page active">
            <div className="sectionhead">
              <h2>Manage brands</h2>
              <button className="btn small" onClick={() => setModal({ type: 'addBrand' })}>
                ＋ Add brand
              </button>
            </div>
            <p className="note">
              Keep your shop’s brand list here. Add a brand once, then select it when adding or
              editing footwear. Renaming a brand updates its existing footwear records.
            </p>
            <div className="panel">
              {allBrandsSorted.length ? (
                allBrandsSorted.map((name) => {
                  const count = db.models.filter(
                    (m) => (m.brand || '').toLowerCase() === name.toLowerCase()
                  ).length;
                  return (
                    <div key={name} className="catitem">
                      <span>
                        <strong>{name}</strong>
                        <span className="meta" style={{ display: 'block' }}>
                          {count} footwear models
                        </span>
                      </span>
                      <span>
                        <button
                          className="btn ghost small"
                          onClick={() => handleRenameBrand(name)}
                        >
                          Rename
                        </button>
                        <button
                          className="btn ghost small"
                          style={{ color: 'var(--red)' }}
                          onClick={() => handleRemoveBrand(name)}
                        >
                          Remove
                        </button>
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="empty">
                  No brands added yet. Tap “Add brand” to create your shop’s brand list.
                </div>
              )}
            </div>
          </section>
        )}

        {/* HISTORY */}
        {page === 'history' && (
          <section className="page active">
            <div className="sectionhead">
              <h2>Stock history</h2>
              <button className="btn secondary small" onClick={exportHistoryCsv}>
                Export CSV
              </button>
            </div>
            <div className="panel">
              {db.history.length ? (
                db.history.slice(0, 100).map((h) => (
                  <div key={h.id} className="historyline">
                    <div>
                      <div className="name">
                        {h.model} · {h.colour} · Size {h.size}
                      </div>
                      <div className="meta">
                        {h.article} · {h.reason} · {new Date(h.date).toLocaleString()}
                      </div>
                    </div>
                    <div className={h.qty >= 0 ? 'plusqty' : 'minusqty'}>
                      {h.qty > 0 ? `+${h.qty}` : h.qty}
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty">
                  No stock transactions yet. Sales and stock receipts will appear here.
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* MODALS */}
      {modal.type !== 'none' && (
        <div
          className="modalback"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal({ type: 'none' });
          }}
        >
          <div className="modal">
            {modal.type === 'addModel' && (
              <AddModelModal
                categories={db.categories}
                brands={db.brands}
                models={db.models}
                saving={saving}
                onClose={() => setModal({ type: 'none' })}
                onToast={toast}
                onSave={handleCreateModel}
              />
            )}

            {modal.type === 'editModel' &&
              (() => {
                const target = db.models.find((m) => m.id === modal.modelId);
                if (!target) return null;
                return (
                  <EditModelModal
                    model={target}
                    categories={db.categories}
                    brands={db.brands}
                    models={db.models}
                    saving={saving}
                    onClose={() => setModal({ type: 'none' })}
                    onToast={toast}
                    onPatchModel={handlePatchModel}
                    onDeleteModel={handleDeleteModel}
                    onOpenAddSize={(modelId, colourId) =>
                      setModal({ type: 'addSize', modelId, colourId })
                    }
                    onOpenAddColour={(modelId) => setModal({ type: 'addColour', modelId })}
                  />
                );
              })()}

            {modal.type === 'adjust' && (
              <AdjustStockModal
                models={db.models}
                initialModelId={modal.modelId}
                initialColourId={modal.colourId}
                initialMode={modal.mode}
                saving={saving}
                onClose={() => setModal({ type: 'none' })}
                onToast={toast}
                onAdjust={handleAdjustStock}
              />
            )}

            {modal.type === 'addCategory' && (
              <AddCategoryModal
                saving={saving}
                onClose={() => setModal({ type: 'none' })}
                onSave={handleAddCategory}
              />
            )}

            {modal.type === 'addBrand' && (
              <AddBrandModal
                saving={saving}
                onClose={() => setModal({ type: 'none' })}
                onSave={handleAddBrand}
              />
            )}

            {modal.type === 'addSize' &&
              (() => {
                const m = db.models.find((x) => x.id === modal.modelId);
                const c = m?.colours.find((x) => x.id === modal.colourId);
                if (!m || !c) return null;
                return (
                  <AddSizeModal
                    colourName={c.name}
                    saving={saving}
                    onBack={() => setModal({ type: 'editModel', modelId: m.id })}
                    onSave={async (size, qty, min) => {
                      await handlePatchModel(
                        m.id,
                        { action: 'addSize', colourId: c.id, size, qty, min },
                        'Size added successfully.'
                      );
                      setModal({ type: 'editModel', modelId: m.id });
                    }}
                  />
                );
              })()}

            {modal.type === 'addColour' &&
              (() => {
                const m = db.models.find((x) => x.id === modal.modelId);
                if (!m) return null;
                return (
                  <AddColourModal
                    model={m}
                    saving={saving}
                    onClose={() => setModal({ type: 'editModel', modelId: m.id })}
                    onSave={async (name, qty, mrp) => {
                      await handlePatchModel(
                        m.id,
                        { action: 'addColour', name, qty, mrp },
                        'Colour added with inherited sizes and minimums.'
                      );
                      setModal({ type: 'editModel', modelId: m.id });
                    }}
                  />
                );
              })()}
          </div>
        </div>
      )}

      {toastMsg && <div className="toast">{toastMsg}</div>}

      {photoViewer && (
        <div
          className="photo-viewer"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPhotoViewer(null);
          }}
        >
          <button
            className="photo-close"
            type="button"
            aria-label="Close photo"
            onClick={() => setPhotoViewer(null)}
          >
            ×
          </button>
          <img src={photoViewer.src} alt={photoViewer.alt} />
          <div className="photo-caption">{photoViewer.caption}</div>
        </div>
      )}
    </div>
  );
}
