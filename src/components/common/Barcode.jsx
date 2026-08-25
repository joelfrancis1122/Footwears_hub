import React, { useMemo } from 'react';
import { generateBarcodeSVG } from '../../utils/barcode';

export default function Barcode({ value, width = 2, height = 48, showText = true, className = '' }) {
  const result = useMemo(() => {
    return generateBarcodeSVG(value, { width, height, showText });
  }, [value, width, height, showText]);

  if (!value || !result) return null;

  return (
    <div
      className={`barcode-wrapper ${className}`}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        background: '#ffffff',
        color: '#0a0a12',
        padding: '6px 10px',
        borderRadius: '6px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
        maxWidth: '100%',
        overflowX: 'auto'
      }}
      dangerouslySetInnerHTML={{ __html: result.svgContent }}
    />
  );
}
