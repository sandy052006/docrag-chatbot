import React from 'react';

/**
 * DocumentCard — displays a single uploaded document.
 * Shows: file name, page/chunk count, size, upload date, Chat + Delete actions.
 */
const DocumentCard = ({ doc, onChat, onDelete, index = 0 }) => {
  function formatSize(bytes) {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }

  return (
    <div
      id={`doc-card-${doc.id}`}
      className="glass-card animate-fade-in"
      style={{ padding: 24, animationDelay: `${index * 0.05}s` }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div style={{ fontSize: 36 }}>📄</div>
        <button
          id={`delete-doc-${doc.id}`}
          className="btn btn-danger"
          style={{ padding: '6px 12px', fontSize: 12 }}
          onClick={() => onDelete(doc.id)}
          title="Delete document and all embeddings"
        >
          🗑️
        </button>
      </div>

      <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10, wordBreak: 'break-word', lineHeight: 1.4 }}>
        {doc.file_name}
      </h3>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <span className="badge badge-indigo">📄 {doc.page_count} pages</span>
        <span className="badge badge-cyan">✂️ {doc.chunk_count} chunks</span>
        {doc.file_size > 0 && (
          <span className="badge badge-yellow">{formatSize(doc.file_size)}</span>
        )}
      </div>

      <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 18 }}>
        Uploaded {new Date(doc.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
      </p>

      <button
        id={`chat-doc-${doc.id}`}
        className="btn btn-primary"
        style={{ width: '100%', justifyContent: 'center' }}
        onClick={() => onChat(doc.id)}
      >
        💬 Start Chat
      </button>
    </div>
  );
};

export default DocumentCard;
