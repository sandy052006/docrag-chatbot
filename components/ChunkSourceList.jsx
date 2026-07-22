import React from 'react';

/**
 * ChunkSourceList — displays source citations after a RAG response.
 * Gap fix: Clickable, shows file name + page number + similarity score + text preview.
 *
 * sources: Array of {
 *   fileName: string,
 *   pageNum: number,
 *   chunkIndex: number,
 *   similarity: number,  // 0–1
 *   preview: string,     // first 120 chars of chunk text
 * }
 */
const ChunkSourceList = ({ sources }) => {
  if (!sources || sources.length === 0) return null;

  return (
    <div style={{ marginTop: 8 }}>
      <p style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
        📎 Sources ({sources.length})
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {sources.map((src, idx) => (
          <details
            key={idx}
            id={`source-${idx}-page-${src.pageNum}`}
            style={{
              background: 'var(--bg-800)',
              border: '1px solid var(--glass-border)',
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden',
              transition: 'var(--transition)',
            }}
          >
            <summary style={{
              padding: '10px 14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              listStyle: 'none',
              userSelect: 'none',
            }}>
              {/* Similarity score bar */}
              <div style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: `conic-gradient(var(--accent-1) ${src.similarity * 360}deg, var(--bg-700) 0)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: 'var(--bg-800)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, fontWeight: 700, color: 'var(--accent-1)',
                }}>
                  {Math.round(src.similarity * 100)}%
                </div>
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {src.fileName}
                </p>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 1 }}>
                  Page {src.pageNum} · Chunk #{src.chunkIndex + 1}
                </p>
              </div>

              <span className="badge badge-indigo" style={{ flexShrink: 0 }}>
                p.{src.pageNum}
              </span>
            </summary>

            {/* Expandable text preview */}
            <div style={{
              padding: '12px 14px',
              borderTop: '1px solid var(--glass-border)',
              fontSize: 12,
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
              fontStyle: 'italic',
            }}>
              "{src.preview}"
            </div>
          </details>
        ))}
      </div>
    </div>
  );
};

export default ChunkSourceList;
