import React, { useState, useEffect, useRef } from 'react';
import Modal from './Modal';
import Button from './Button';
import Input from './Input';
import {
  Camera,
  Scan,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Volume2,
  Upload,
  Zap,
} from 'lucide-react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import toast from 'react-hot-toast';

// Simple audio beep generator for scan feedback
function playBeepSound() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime); // 880Hz A5 note
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch (e) {
    // Audio may be blocked until first user interaction
  }
}

export default function BarcodeScannerModal({ isOpen, onClose, onScan, availableProducts = [] }) {
  const [manualCode, setManualCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [hasCameraError, setHasCameraError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [lastScannedCode, setLastScannedCode] = useState('');
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');

  const videoRef = useRef(null);
  const codeReaderRef = useRef(null);
  const controlsRef = useRef(null);

  // Initialize ZXing Reader
  useEffect(() => {
    codeReaderRef.current = new BrowserMultiFormatReader();

    // Enumerate video devices
    BrowserMultiFormatReader.listVideoInputDevices()
      .then(videoDevices => {
        setDevices(videoDevices);
        if (videoDevices.length > 0) {
          // Prefer back/environment camera if available
          const backCam = videoDevices.find(d =>
            d.label.toLowerCase().includes('back') ||
            d.label.toLowerCase().includes('rear') ||
            d.label.toLowerCase().includes('environment')
          );
          setSelectedDeviceId(backCam ? backCam.deviceId : videoDevices[0].deviceId);
        }
      })
      .catch(err => {
        console.warn('Could not enumerate cameras:', err);
      });

    return () => {
      stopScanner();
    };
  }, []);

  // Hardware USB/Bluetooth Barcode reader listener
  useEffect(() => {
    if (!isOpen) return;

    let buffer = '';
    let lastKeyTime = Date.now();

    const handleKeyDown = (e) => {
      // Ignore if focus is in a regular text input
      if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        return;
      }

      const currentTime = Date.now();
      if (currentTime - lastKeyTime > 120) {
        buffer = ''; // Reset if slow typing
      }
      lastKeyTime = currentTime;

      if (e.key === 'Enter') {
        if (buffer.length >= 2) {
          handleSuccessfulScan(buffer);
          buffer = '';
        }
      } else if (e.key.length === 1) {
        buffer += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Start / Stop camera scanning when modal opens or cameraActive changes
  useEffect(() => {
    if (isOpen && cameraActive) {
      startScanner();
    } else {
      stopScanner();
    }
    return () => stopScanner();
  }, [isOpen, cameraActive, selectedDeviceId]);

  // Automatically turn on camera when modal is opened for fast scanning
  useEffect(() => {
    if (isOpen) {
      setCameraActive(true);
    } else {
      setCameraActive(false);
      setLastScannedCode('');
    }
  }, [isOpen]);

  const startScanner = async () => {
    if (!videoRef.current || !codeReaderRef.current) return;
    setHasCameraError(false);
    setErrorMessage('');

    try {
      stopScanner();

      const deviceId = selectedDeviceId || undefined;
      const controls = await codeReaderRef.current.decodeFromVideoDevice(
        deviceId,
        videoRef.current,
        (result, error) => {
          if (result) {
            const scannedText = result.getText();
            if (scannedText) {
              handleSuccessfulScan(scannedText);
            }
          }
          // Error in continuous decoding is normal between frames
        }
      );
      controlsRef.current = controls;
    } catch (err) {
      console.error('Camera barcode scanning error:', err);
      setHasCameraError(true);
      setErrorMessage(err.message || 'Camera permission denied or camera in use by another app');
    }
  };

  const stopScanner = () => {
    if (controlsRef.current) {
      controlsRef.current.stop();
      controlsRef.current = null;
    }
  };

  const handleSuccessfulScan = (code) => {
    if (!code || !code.trim()) return;
    const clean = code.trim().toUpperCase();

    // Prevent immediate duplicate firing
    if (clean === lastScannedCode) return;
    setLastScannedCode(clean);

    playBeepSound();
    toast.success(`Barcode Scanned: ${clean}`, { icon: '🎯', duration: 3000 });
    onScan(clean);

    setTimeout(() => {
      onClose();
    }, 400);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) {
      toast.error('Please enter a SKU or barcode number');
      return;
    }
    handleSuccessfulScan(manualCode);
    setManualCode('');
  };

  // Image upload barcode decoding
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !codeReaderRef.current) return;

    try {
      const imgUrl = URL.createObjectURL(file);
      const result = await codeReaderRef.current.decodeFromImageUrl(imgUrl);
      if (result && result.getText()) {
        handleSuccessfulScan(result.getText());
      } else {
        toast.error('Could not detect a barcode in that image');
      }
      URL.revokeObjectURL(imgUrl);
    } catch (err) {
      toast.error('No clear barcode detected in the uploaded photo');
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Live Camera Barcode Scanner" size="md">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        {/* Live Video Viewport */}
        <div
          style={{
            position: 'relative',
            height: '260px',
            background: '#0a0a12',
            borderRadius: 'var(--border-radius-lg)',
            border: '2px solid var(--color-accent-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            boxShadow: '0 0 20px rgba(124, 106, 255, 0.25)',
          }}
        >
          {cameraActive && !hasCameraError ? (
            <>
              <video
                ref={videoRef}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                playsInline
                muted
              />

              {/* Target Aim Box */}
              <div
                style={{
                  position: 'absolute',
                  width: '200px',
                  height: '140px',
                  border: '2px solid rgba(0, 212, 170, 0.8)',
                  borderRadius: '12px',
                  boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.5)',
                  pointerEvents: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {/* Red Laser Sweep Animation */}
                <div
                  style={{
                    width: '90%',
                    height: '2px',
                    background: '#ef4444',
                    boxShadow: '0 0 8px #ef4444',
                    animation: 'pulse 1.2s infinite',
                  }}
                />
              </div>

              <div
                style={{
                  position: 'absolute',
                  bottom: '10px',
                  background: 'rgba(0,0,0,0.7)',
                  color: '#fff',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '11px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Zap size={13} color="#00d4aa" />
                <span>Align barcode within the green frame</span>
              </div>
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: 'var(--space-4)', color: 'var(--color-text-secondary)' }}>
              <Scan size={48} style={{ color: 'var(--color-accent-primary)', marginBottom: '8px' }} />
              <p style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>Camera Paused</p>
              <p style={{ fontSize: 'var(--font-size-xs)', marginTop: '4px' }}>
                Click 'Enable Camera' below or scan via USB hardware reader
              </p>
            </div>
          )}
        </div>

        {/* Camera Selector & Toggle */}
        <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          {devices.length > 1 && (
            <select
              className="input-group__input"
              value={selectedDeviceId}
              onChange={(e) => setSelectedDeviceId(e.target.value)}
              style={{ flex: 1, minWidth: '160px', height: '38px' }}
            >
              {devices.map(d => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || `Camera ${d.deviceId.slice(0, 5)}`}
                </option>
              ))}
            </select>
          )}

          <Button
            type="button"
            variant={cameraActive ? 'secondary' : 'primary'}
            icon={Camera}
            onClick={() => setCameraActive(!cameraActive)}
            style={{ flex: 1 }}
          >
            {cameraActive ? 'Pause Camera' : 'Enable Camera'}
          </Button>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '0 14px',
              height: '38px',
              background: 'var(--color-bg-glass)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--border-radius-md)',
              color: 'var(--color-text-primary)',
              fontSize: 'var(--font-size-xs)',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Upload size={14} />
            <span>Scan Photo</span>
            <input type="file" accept="image/*" onChange={handleImageUpload} hidden />
          </label>
        </div>

        {hasCameraError && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-warning)', fontSize: 'var(--font-size-xs)', background: 'var(--color-bg-glass)', padding: '10px', borderRadius: '6px' }}>
            <AlertCircle size={16} />
            <span>{errorMessage || 'Camera access not permitted. You can type SKU or tap sample barcodes below.'}</span>
          </div>
        )}

        {/* Manual SKU Input Form */}
        <form onSubmit={handleManualSubmit} style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <Input
            placeholder="Or type SKU (e.g. NK-SN-1001) / USB scan..."
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            style={{ flex: 1 }}
          />
          <Button type="submit" variant="primary">Add to Bill</Button>
        </form>

        {/* Quick Sample Barcodes for 1-Click Simulation */}
        {availableProducts.length > 0 && (
          <div>
            <label style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Quick-Tap Sample Store Footwear:
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
              {availableProducts.slice(0, 6).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSuccessfulScan(p.sku)}
                  style={{
                    background: 'var(--color-bg-glass)',
                    border: '1px solid var(--border-color)',
                    padding: '6px 10px',
                    borderRadius: 'var(--border-radius-sm)',
                    color: 'var(--color-text-primary)',
                    fontSize: 'var(--font-size-xs)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Sparkles size={12} style={{ color: 'var(--color-accent-secondary)' }} />
                  <strong>{p.sku}</strong> — {p.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
