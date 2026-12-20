import { useState } from 'react';
import { Camera, ScanLine, Upload } from 'lucide-react';

interface ScanPickerProps {
  onFile: (file: File) => void;
  onChoose: () => void;
  onCamera: () => void;
}

export function ScanPicker({ onFile, onChoose, onCamera }: ScanPickerProps) {
  const [dragging, setDragging] = useState(false);
  return (
      <div
        data-testid="vision-dropzone"
        onDragOver={event => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={event => {
          if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
            setDragging(false);
          }
        }}
        onDrop={event => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) onFile(file);
        }}
        className={`rounded-card border border-dashed px-4 py-6 text-center transition-colors sm:py-8 ${
          dragging ? 'border-primary bg-primary-soft' : 'border-border-strong bg-canvas'
        }`}
      >
        <ScanLine className="mx-auto mb-3 h-10 w-10 text-primary" strokeWidth={1.6} aria-hidden="true" />
        <h3 className="font-serif text-xl font-bold text-ink sm:text-2xl">
          <span className="sm:hidden">Chụp hoặc chọn ảnh</span>
          <span className="hidden sm:inline">{dragging ? 'Thả ảnh để quét' : 'Kéo thả ảnh vào đây'}</span>
        </h3>
        <p className="mt-1 text-sm text-muted">JPG, PNG hoặc WebP · Tối đa 5 MB</p>
        <div className="mt-5 flex flex-col-reverse justify-center gap-2.5 sm:flex-row">
          <button type="button" data-testid="vision-select-file-btn" onClick={onChoose}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control border border-border-strong bg-surface px-5 text-sm font-semibold text-ink hover:bg-warm sm:border-transparent sm:bg-primary sm:text-white sm:hover:bg-primary-hover">
            <Upload className="h-5 w-5" aria-hidden="true" /> Chọn ảnh từ máy
          </button>
          <button type="button" data-testid="vision-open-camera-btn" onClick={onCamera}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control border border-transparent bg-primary px-5 text-sm font-semibold text-white hover:bg-primary-hover sm:border-border-strong sm:bg-surface sm:text-ink sm:hover:bg-warm">
            <Camera className="h-5 w-5" aria-hidden="true" /> Chụp ảnh
          </button>
        </div>
      </div>
  );
}
