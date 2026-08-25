import React, { useRef } from 'react';
import Modal from './Modal';
import Button from './Button';
import Barcode from './Barcode';
import { Printer, Download, Share2, CheckCircle2 } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../../utils/helpers';
import toast from 'react-hot-toast';

export default function ReceiptModal({ isOpen, onClose, sale, settings }) {
  const printRef = useRef(null);

  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Receipt — ${sale.invoiceNumber}`} size="md">
      <div className="receipt-container">
        {/* Printable Area */}
        <div className="receipt-paper" ref={printRef} id="printable-receipt">
          {/* Header */}
          <div className="receipt-header">
            <h2 className="receipt-shop-name">{settings?.shopName || 'FootWear Hub'}</h2>
            <p className="receipt-shop-sub">{sale.storeName || 'Main Store Branch'}</p>
            <p className="receipt-shop-sub">{settings?.shopAddress || '42, Commercial Street, Bangalore'}</p>
            <p className="receipt-shop-sub">Tel: {settings?.shopPhone || '+91 9876543210'}</p>
            {settings?.gstNumber && <p className="receipt-shop-sub">GSTIN: {settings.gstNumber}</p>}
          </div>

          <div className="receipt-divider" />

          {/* Invoice Meta */}
          <div className="receipt-meta-grid">
            <div>
              <span className="receipt-label">Invoice No:</span>
              <strong>{sale.invoiceNumber}</strong>
            </div>
            <div>
              <span className="receipt-label">Date:</span>
              <span>{formatDateTime(sale.createdAt)}</span>
            </div>
            <div>
              <span className="receipt-label">Customer:</span>
              <span>{sale.customerName || 'Walk-in'}</span>
            </div>
            <div>
              <span className="receipt-label">Payment:</span>
              <span className="receipt-badge">{sale.paymentMode || 'Cash'}</span>
            </div>
          </div>

          <div className="receipt-divider" />

          {/* Items Table */}
          <table className="receipt-table">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Item</th>
                <th style={{ textAlign: 'center' }}>Sz</th>
                <th style={{ textAlign: 'center' }}>Qty</th>
                <th style={{ textAlign: 'right' }}>Price</th>
                <th style={{ textAlign: 'right' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item, index) => (
                <tr key={index}>
                  <td style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 600 }}>{item.productName}</div>
                    <div style={{ fontSize: '11px', color: '#666' }}>SKU: {item.sku || 'N/A'}</div>
                  </td>
                  <td style={{ textAlign: 'center' }}>{item.size}</td>
                  <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                  <td style={{ textAlign: 'right' }}>{formatCurrency(item.price)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>
                    {formatCurrency(item.price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="receipt-divider" />

          {/* Totals Calculation */}
          <div className="receipt-totals">
            <div className="receipt-total-row">
              <span>Subtotal:</span>
              <span>{formatCurrency(sale.subtotal)}</span>
            </div>
            {sale.promoDiscount > 0 && (
              <div className="receipt-total-row receipt-discount">
                <span>Promo Discount:</span>
                <span>-{formatCurrency(sale.promoDiscount)}</span>
              </div>
            )}
            {sale.discount > 0 && (
              <div className="receipt-total-row receipt-discount">
                <span>Direct Discount:</span>
                <span>-{formatCurrency(sale.discount)}</span>
              </div>
            )}
            {sale.tax > 0 && (
              <div className="receipt-total-row">
                <span>GST / Tax ({settings?.taxRate || 12}%):</span>
                <span>+{formatCurrency(sale.tax)}</span>
              </div>
            )}
            <div className="receipt-total-row receipt-grand-total">
              <span>Grand Total:</span>
              <span>{formatCurrency(sale.total)}</span>
            </div>
          </div>

          {/* Barcode & Footer */}
          <div className="receipt-footer">
            <div style={{ margin: '12px 0 8px 0', display: 'flex', justifyContent: 'center' }}>
              <Barcode value={sale.invoiceNumber} height={36} width={1.8} />
            </div>
            <p className="receipt-thankyou">Thank you for shopping with us!</p>
            <p className="receipt-policy">Exchange allowed within 7 days with original invoice and tags intact.</p>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="receipt-actions no-print">
          <Button variant="ghost" onClick={onClose}>Close</Button>
          <Button variant="primary" icon={Printer} onClick={handlePrint}>Print Receipt / Invoice</Button>
        </div>
      </div>

      <style>{`
        .receipt-container {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .receipt-paper {
          background: #ffffff;
          color: #111111;
          padding: 24px;
          border-radius: 8px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.15);
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          font-size: 13px;
          line-height: 1.4;
        }
        .receipt-header {
          text-align: center;
        }
        .receipt-shop-name {
          font-size: 20px;
          font-weight: 800;
          color: #0a0a12;
          margin-bottom: 2px;
        }
        .receipt-shop-sub {
          color: #555;
          font-size: 12px;
          margin: 1px 0;
        }
        .receipt-divider {
          border-bottom: 1px dashed #ccc;
          margin: 12px 0;
        }
        .receipt-meta-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px 12px;
          font-size: 12px;
        }
        .receipt-label {
          color: #666;
          margin-right: 4px;
        }
        .receipt-badge {
          display: inline-block;
          background: #f0f0f5;
          padding: 2px 6px;
          border-radius: 4px;
          font-weight: 600;
        }
        .receipt-table {
          width: 100%;
          border-collapse: collapse;
          margin: 8px 0;
          font-size: 12px;
        }
        .receipt-table th {
          border-bottom: 1px solid #ddd;
          padding: 6px 4px;
          font-weight: 700;
          color: #333;
        }
        .receipt-table td {
          padding: 8px 4px;
          border-bottom: 1px solid #f2f2f2;
          color: #222;
        }
        .receipt-totals {
          display: flex;
          flex-direction: column;
          gap: 4px;
          margin-top: 8px;
        }
        .receipt-total-row {
          display: flex;
          justify-content: space-between;
          font-size: 13px;
          color: #444;
        }
        .receipt-discount {
          color: #dc2626;
          font-weight: 500;
        }
        .receipt-grand-total {
          font-size: 16px;
          font-weight: 800;
          color: #111;
          border-top: 2px solid #111;
          padding-top: 6px;
          margin-top: 4px;
        }
        .receipt-loyalty-box {
          background: #e6f9f4;
          border: 1px solid #a4e9d7;
          border-radius: 6px;
          padding: 8px 12px;
          margin-top: 12px;
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #007a5e;
        }
        .receipt-footer {
          text-align: center;
          margin-top: 12px;
        }
        .receipt-thankyou {
          font-weight: 700;
          font-size: 13px;
          color: #222;
        }
        .receipt-policy {
          font-size: 11px;
          color: #777;
          margin-top: 2px;
        }
        .receipt-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
        }

        @media print {
          body * {
            visibility: hidden;
          }
          #printable-receipt, #printable-receipt * {
            visibility: visible;
          }
          #printable-receipt {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 0;
            box-shadow: none;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </Modal>
  );
}
