import { useRef, useState } from 'react';
import { ImagePlus, RefreshCw, Trash2 } from 'lucide-react';

const MAX_BYTES = 15 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function PhotoUploader({ previewUrl, onFileSelect, onRemove, uploading = false, onError }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const validateAndEmit = (file) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      onError?.('Unsupported format. Please upload JPG, JPEG, PNG, or WebP.');
      return;
    }
    if (file.size > MAX_BYTES) {
      onError?.('File is too large. Maximum allowed size is 15 MB.');
      return;
    }
    onFileSelect(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    validateAndEmit(file);
  };

  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
        2. Upload Personal Photo
      </label>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          validateAndEmit(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {!previewUrl ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
            dragOver
              ? 'border-[#FC4C02] bg-[#FC4C02]/10'
              : 'border-zinc-700 bg-[#1D1D1D]/70 hover:border-zinc-500'
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-[#FC4C02]/15 text-[#FC4C02] flex items-center justify-center mx-auto mb-3">
            <ImagePlus className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-white">
            Drop your running or portrait photo here
          </p>
          <p className="text-xs text-zinc-400 mt-1">
            Click to browse • JPG, PNG, WebP • Max 15 MB
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-800 bg-[#1D1D1D] p-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={previewUrl}
              alt="Uploaded preview"
              className="w-14 h-14 rounded-xl object-cover border border-zinc-700 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">Personal Photo Ready</p>
              <p className="text-xs text-zinc-400">
                {uploading ? 'Uploading to server...' : 'Adjust crop & position below'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 bg-[#141414] hover:bg-zinc-800 text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Replace
            </button>
            <button
              type="button"
              onClick={onRemove}
              aria-label="Remove photo"
              className="p-2 rounded-lg border border-zinc-700 bg-[#141414] hover:text-red-400 hover:border-red-500/40 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
