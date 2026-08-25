import './Settings.css';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import {
  Save,
  Download,
  Upload,
  Sliders,
  Store as StoreIcon,
  HardDrive,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function Settings() {
  const {
    settings,
    updateSettings,
    exportData,
    importData,
  } = useApp();

  const [form, setForm] = useState({ ...settings });

  const handleSave = () => {
    updateSettings(form);
    toast.success('Shop profile & settings saved!');
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const success = await importData(ev.target.result);
      if (success) toast.success('Database restored successfully from backup!');
      else toast.error('Invalid backup JSON file');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="settings page-enter">
      {/* Shop Profile */}
      <Card padding="md">
        <h3 className="settings__section-title">
          <StoreIcon size={18} style={{ display: 'inline', marginRight: 8, verticalAlign: 'middle' }} />
          Shop Profile & Invoicing Details
        </h3>
        <div className="settings__form">
          <div className="modal__form-row">
            <Input
              label="Shop Legal Name"
              value={form.shopName || ''}
              onChange={(e) => setForm(prev => ({ ...prev, shopName: e.target.value }))}
              placeholder="Your shop name"
            />
            <Input
              label="Contact Phone"
              value={form.shopPhone || ''}
              onChange={(e) => setForm(prev => ({ ...prev, shopPhone: e.target.value }))}
              placeholder="Shop phone"
            />
          </div>

          <div className="modal__form-row">
            <Input
              label="Email Address"
              value={form.shopEmail || ''}
              onChange={(e) => setForm(prev => ({ ...prev, shopEmail: e.target.value }))}
              placeholder="contact@email.com"
            />
            <Input
              label="GST / Tax Identification Number"
              value={form.gstNumber || ''}
              onChange={(e) => setForm(prev => ({ ...prev, gstNumber: e.target.value }))}
              placeholder="GSTIN"
            />
          </div>

          <Input
            label="Shop Physical Address"
            type="textarea"
            value={form.shopAddress || ''}
            onChange={(e) => setForm(prev => ({ ...prev, shopAddress: e.target.value }))}
            placeholder="Full shop address for receipts and invoices..."
          />
        </div>
      </Card>

      {/* Tax & Inventory Defaults */}
      <Card padding="md">
        <h3 className="settings__section-title">
          <Sliders size={18} style={{ display: 'inline', marginRight: 8, verticalAlign: 'middle' }} />
          Tax & Inventory Defaults
        </h3>
        <div className="settings__form">
          <div className="modal__form-row">
            <Input
              label="GST / Sales Tax Rate (%)"
              type="number"
              value={form.taxRate || ''}
              onChange={(e) => setForm(prev => ({ ...prev, taxRate: parseFloat(e.target.value) || 0 }))}
              placeholder="12"
            />
            <Input
              label="Default Low Stock Threshold"
              type="number"
              value={form.lowStockDefault || ''}
              onChange={(e) => setForm(prev => ({ ...prev, lowStockDefault: parseInt(e.target.value, 10) || 5 }))}
              placeholder="5"
            />
          </div>
        </div>
      </Card>

      {/* Save Settings Bar */}
      <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
        <Button icon={Save} onClick={handleSave} size="lg">
          Save All Settings
        </Button>
      </div>

      {/* Data Backup & Restore */}
      <Card padding="md">
        <h3 className="settings__section-title">
          <HardDrive size={18} style={{ display: 'inline', marginRight: 8, verticalAlign: 'middle' }} />
          Database Backup & Restore
        </h3>
        <p className="settings__description">
          Export full collection dumps into portable JSON files for offline backup or migration.
        </p>

        <div className="settings__data-actions">
          <Button icon={Download} variant="secondary" onClick={exportData}>
            Export Database Backup (JSON)
          </Button>
          <label className="settings__import-btn">
            <Upload size={18} />
            <span>Restore Backup</span>
            <input type="file" accept=".json" onChange={handleImport} hidden />
          </label>
        </div>
      </Card>
    </div>
  );
}
