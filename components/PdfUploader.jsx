import React, { useRef } from 'react';

/**
 * PdfUploader — drag-and-drop PDF upload zone with validation.
 * This is a simple reusable component; the full upload logic lives in documents.js.
 *
 * Props:
 *   onUpload: (file: File) => void
 *   disabled: boolean
 */
const PdfUploader = ({ onUpload, disabled = false }) => {
  const inputRef = useRef();

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
    // Reset so the same file can be re-selected after an error
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) onUpload(file);
  };

  return (
    <div
      id="pdf-uploader"
      style={{
        border: '2px dashed var(--glass-border)',
        borderRadius: 'var(--radius-lg)',
        padding: '40px 24px',
        textAlign: 'center',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.6 : 1,
        transition: 'var(--transition)',
      }}
      onClick={() => !disabled && inputRef.current?.click()}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        id="pdf-file-input"
        accept="application/pdf"
        onChange={handleChange}
        disabled={disabled}
        style={{ display: 'none' }}
      />
      <div style={{ fontSize: 40, marginBottom: 12 }}>📄</div>
      <p style={{ fontWeight: 600, marginBottom: 4 }}>Drag & drop a PDF</p>
      <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>or click to browse · Max 50 MB</p>
    </div>
  );
};

export default PdfUploader;
