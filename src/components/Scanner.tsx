import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { QRParser } from '../lib/qr-parser';
import { X, CameraOff, RefreshCw } from 'lucide-react';

interface ScannerProps {
  onScan: (data: { student_number: string | null; full_name: string; course: string }) => void;
  onClose: () => void;
  onError: (msg: string) => void;
}

export const Scanner: React.FC<ScannerProps> = ({ onScan, onClose, onError }) => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScanTime = useRef<number>(0);

  const startScanner = async () => {
    setIsInitializing(true);
    try {
      // Ensure any existing instance is cleared
      if (scannerRef.current) {
        try {
          await scannerRef.current.stop();
        } catch (e) {
          // Ignore stop errors
        }
      }

      const html5QrCode = new Html5Qrcode("reader", {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false
      });
      scannerRef.current = html5QrCode;

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0
      };

      await html5QrCode.start(
        { facingMode: "environment" }, // Prefer back camera
        config,
        (decodedText) => {
          const now = Date.now();
          if (now - lastScanTime.current < 800) return;
          
          lastScanTime.current = now;
          const parsed = QRParser.parse(decodedText);
          
          if (QRParser.validate(parsed)) {
            onScan(parsed!);
          } else {
            onError("Invalid QR Code Format");
          }
        },
        () => {
          // Frame scan error - ignore
        }
      );
      
      setHasPermission(true);
    } catch (err: any) {
      console.error("Camera start error:", err);
      setHasPermission(false);
      onError(err.message || "Could not access camera");
    } finally {
      setIsInitializing(false);
    }
  };

  useEffect(() => {
    startScanner();

    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      <div className="p-4 flex justify-between items-center text-white bg-black/50 backdrop-blur-md z-10">
        <h2 className="text-lg font-medium">Scan Attendance</h2>
        <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10">
          <X size={24} />
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center bg-black relative">
        {isInitializing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-4 z-20 bg-black">
            <RefreshCw className="animate-spin text-primary" size={48} />
            <p className="text-sm font-medium">Initializing Camera...</p>
          </div>
        )}

        {hasPermission === false && !isInitializing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-8 text-center gap-4 z-20 bg-black">
            <div className="w-20 h-20 rounded-full bg-rose-500/20 flex items-center justify-center text-rose-500 mb-2">
              <CameraOff size={40} />
            </div>
            <h3 className="text-xl font-bold">Camera Access Denied</h3>
            <p className="text-sm text-white/60 max-w-xs">
              Please enable camera permissions in your browser settings to use the scanner.
            </p>
            <button 
              onClick={startScanner}
              className="mt-4 px-6 py-2 bg-white text-black rounded-full font-bold hover:bg-white/90"
            >
              Try Again
            </button>
          </div>
        )}

        <div id="reader" className="w-full h-full max-w-md max-h-[70vh] overflow-hidden"></div>
        
        {/* Custom Overlay UI */}
        {hasPermission && !isInitializing && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-[250px] h-[250px] border-2 border-primary rounded-2xl relative">
              <div className="absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4 border-primary rounded-tl-lg"></div>
              <div className="absolute -top-1 -right-1 w-8 h-8 border-t-4 border-r-4 border-primary rounded-tr-lg"></div>
              <div className="absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4 border-primary rounded-bl-lg"></div>
              <div className="absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-r-4 border-primary rounded-br-lg"></div>
              
              {/* Scanning Line Animation */}
              <div className="absolute left-0 right-0 h-0.5 bg-primary/50 shadow-[0_0_15px_rgba(103,80,164,0.8)] animate-[scan_2s_ease-in-out_infinite]"></div>
            </div>
          </div>
        )}
      </div>

      <div className="p-8 text-center text-white/70 text-sm bg-black/50 z-10">
        Align the QR code within the frame to scan.
      </div>

      <style>{`
        @keyframes scan {
          0%, 100% { top: 0%; }
          50% { top: 100%; }
        }
        #reader video {
          object-fit: cover !important;
          width: 100% !important;
          height: 100% !important;
        }
      `}</style>
    </div>
  );
};
