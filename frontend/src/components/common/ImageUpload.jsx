/**
 * Reusable image upload component.
 *
 * Props:
 *   currentUrl   — existing image URL (data URI or https)
 *   onUpload     — async fn(file: File) => void  called when user confirms
 *   shape        — 'circle' | 'square'  (default: 'circle')
 *   size         — tailwind size class for the preview (default: 'w-24 h-24')
 *   label        — text shown below the avatar
 *   disabled     — disables the upload button
 */

import { useState, useRef } from 'react';
import { Camera, X, Upload, User } from 'lucide-react';

const MAX_MB = 2;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

const ImageUpload = ({
  currentUrl = null,
  onUpload,
  shape = 'circle',
  size = 'w-24 h-24',
  label = 'Upload photo',
  disabled = false,
}) => {
  const inputRef = useRef(null);
  const [preview, setPreview]   = useState(null);   // local preview before upload
  const [file, setFile]         = useState(null);
  const [error, setError]       = useState('');
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess]   = useState(false);

  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';
  const displayUrl = preview || currentUrl;

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setError('');
    setSuccess(false);

    if (!ALLOWED.includes(f.type)) {
      setError('Only JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setError(`Image must be smaller than ${MAX_MB} MB.`);
      return;
    }

    setFile(f);
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(f);
  };

  const handleUpload = async () => {
    if (!file || !onUpload) return;
    setUploading(true);
    setError('');
    try {
      await onUpload(file);
      setSuccess(true);
      setFile(null);
      setPreview(null);
    } catch (err) {
      setError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setFile(null);
    setPreview(null);
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Preview */}
      <div className={`relative ${size} shrink-0`}>
        <div className={`${size} ${shapeClass} overflow-hidden bg-gray-100 border-2 border-gray-200 flex items-center justify-center`}>
          {displayUrl ? (
            <img
              src={displayUrl}
              alt="Profile"
              className="w-full h-full object-cover"
            />
          ) : (
            <User size={32} className="text-gray-400" />
          )}
        </div>

        {/* Camera button overlay */}
        {!disabled && !file && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className={`absolute bottom-0 right-0 w-8 h-8 bg-blue-600 hover:bg-blue-700 text-white ${shapeClass === 'rounded-full' ? 'rounded-full' : 'rounded-lg'} flex items-center justify-center shadow-md transition`}
            title="Change photo"
          >
            <Camera size={14} />
          </button>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
        disabled={disabled}
      />

      {/* Error */}
      {error && (
        <p className="text-xs text-red-600 text-center max-w-[200px]">{error}</p>
      )}

      {/* Success */}
      {success && !file && (
        <p className="text-xs text-green-600 text-center">Photo updated ✓</p>
      )}

      {/* Confirm / cancel when a new file is selected */}
      {file && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUpload}
            disabled={uploading}
            className="flex items-center gap-1.5 text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-60"
          >
            {uploading
              ? <span className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />
              : <Upload size={12} />}
            {uploading ? 'Uploading…' : 'Upload'}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={uploading}
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 px-2 py-1.5 border border-gray-300 rounded-lg"
          >
            <X size={12} />
            Cancel
          </button>
        </div>
      )}

      {/* Label */}
      {!file && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="text-xs text-blue-600 hover:text-blue-800 disabled:text-gray-400 disabled:cursor-not-allowed"
        >
          {label}
        </button>
      )}
    </div>
  );
};

export default ImageUpload;
