import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

const UPLOAD_STAGES = {
  upload:    { label: 'Uploading file…',          pct: 15 },
  parsing:   { label: 'Extracting text (pdf-parse)…', pct: 35 },
  chunking:  { label: 'Chunking (500 tokens + 75 overlap)…', pct: 50 },
  embedding: { label: 'Embedding (OpenAI batch)…', pct: 75 },
  storing:   { label: 'Storing in pgvector…',      pct: 90 },
  done:      { label: 'Ready for chat! ✅',          pct: 100 },
  error:     { label: 'Error ❌',                    pct: 0 },
};

function formatSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function DocumentsPage() {
  const router = useRouter();
  const [documents, setDocuments] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadState, setUploadState] = useState(null);
  const [error, setError] = useState('');

  const fetchDocuments = useCallback(async () => {
    const res = await fetch('/api/documents');
    const json = await res.json();
    if (json.documents) setDocuments(json.documents);
  }, []);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);

  const uploadFile = async (file) => {
    if (!file || !file.name.endsWith('.pdf')) {
      setError('Please select a PDF file.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError('File too large. Maximum 50 MB.');
      return;
    }

    setError('');
    setUploading(true);
    setUploadState({ stage: 'upload', message: 'Starting upload…', pct: 5 });

    const form = new FormData();
    form.append('file', file);

    try {
      const res = await fetch('/api/upload', { method: 'POST', body: form });
      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value);
        const lines = text.split('\n').filter(l => l.startsWith('data: '));
        for (const line of lines) {
          try {
            const event = JSON.parse(line.slice(6));
            const stageInfo = UPLOAD_STAGES[event.stage] || {};
            setUploadState({
              stage:   event.stage,
              message: event.message,
              pct:     stageInfo.pct || 50,
              data:    event,
            });
            if (event.stage === 'done') {
              await fetchDocuments();
              setTimeout(() => {
                setUploading(false);
                setUploadState(null);
              }, 1500);
            }
            if (event.stage === 'error') {
              setError(event.message);
              setUploading(false);
            }
          } catch {}
        }
      }
    } catch (err) {
      setError(err.message);
      setUploading(false);
    }
  };

  const deleteDocument = async (id) => {
    if (!confirm('Delete this document and all its embeddings?')) return;
    await fetch('/api/documents', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ documentId: id }),
    });
    setDocuments(d => d.filter(doc => doc.id !== id));
  };


  return (
    <>
      <Head>
        <title>My Documents — DocRAG</title>
        <meta name="description" content="Manage your uploaded PDF documents and start AI-powered chats." />
      </Head>

      {/* Navbar */}
      <nav style={{
        borderBottom: '1px solid var(--glass-border)', padding: '0 24px', height: 64,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'rgba(10,14,26,0.8)', backdropFilter: 'blur(20px)',
        position: 'sticky', top: 0, zIndex: 100,
      }}>
        <button onClick={() => router.push('/')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, fontWeight: 800 }}>
          <span className="gradient-text">DocRAG</span>
        </button>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Demo User</span>
        </div>
      </nav>

      <div className="container" style={{ paddingTop: 40, paddingBottom: 80 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>My Documents</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 40 }}>
          {documents.length} document{documents.length !== 1 ? 's' : ''} · {documents.reduce((a, d) => a + d.chunk_count, 0)} total chunks
        </p>

        {/* Upload zone */}
        <div
          className="glass-card"
          style={{
            border: `2px dashed ${dragging ? 'var(--accent-1)' : 'var(--glass-border)'}`,
            borderRadius: 'var(--radius-lg)',
            padding: '48px 24px',
            textAlign: 'center',
            marginBottom: 40,
            cursor: uploading ? 'default' : 'pointer',
            transition: 'all 0.2s',
            background: dragging ? 'rgba(99,102,241,0.05)' : 'var(--glass-bg)',
          }}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={e => { e.preventDefault(); setDragging(false); if (!uploading) uploadFile(e.dataTransfer.files[0]); }}
          onClick={() => { if (!uploading) document.getElementById('pdf-input').click(); }}
        >
          <input id="pdf-input" type="file" accept="application/pdf" style={{ display: 'none' }}
            onChange={e => uploadFile(e.target.files[0])} />

          {uploading && uploadState ? (
            <div style={{ maxWidth: 400, margin: '0 auto' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>⚙️</div>
              <p style={{ fontWeight: 600, marginBottom: 16 }}>{uploadState.message}</p>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${uploadState.pct}%` }} />
              </div>
              {uploadState.data?.chunkCount && (
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                  {uploadState.data.chunkCount} chunks to embed
                </p>
              )}
            </div>
          ) : (
            <>
              <div style={{ fontSize: 48, marginBottom: 12 }}>📄</div>
              <p style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>
                {dragging ? 'Drop your PDF here' : 'Drag & drop a PDF'}
              </p>
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>or click to browse · Max 50 MB</p>
            </>
          )}
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 'var(--radius-md)', padding: '12px 16px', marginBottom: 24, color: 'var(--danger)' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Document grid */}
        {documents.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
            <p>No documents yet. Upload your first PDF above.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
            {documents.map((doc, i) => (
              <div key={doc.id} className="glass-card animate-fade-in" style={{ padding: 24, animationDelay: `${i * 0.05}s` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div style={{ fontSize: 36 }}>📄</div>
                  <button className="btn btn-danger" style={{ padding: '6px 12px', fontSize: 12 }}
                    onClick={() => deleteDocument(doc.id)}>🗑️</button>
                </div>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8, wordBreak: 'break-word' }}>{doc.file_name}</h3>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
                  <span className="badge badge-indigo">📄 {doc.page_count} pages</span>
                  <span className="badge badge-cyan">✂️ {doc.chunk_count} chunks</span>
                  <span className="badge badge-yellow">{formatSize(doc.file_size)}</span>
                </div>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 16 }}>
                  {new Date(doc.created_at).toLocaleDateString()}
                </p>
                <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => router.push(`/chat/${doc.id}`)}>
                  💬 Start Chat
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
