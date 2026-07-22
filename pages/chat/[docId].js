import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import ChunkSourceList from '../../components/ChunkSourceList';

export default function ChatPage() {
  const router = useRouter();
  const { docId } = router.query;

  const [messages, setMessages]   = useState([]);
  const [query, setQuery]         = useState('');
  const [streaming, setStreaming] = useState(false);
  const [docName, setDocName]     = useState('Document');
  const messagesEndRef            = useRef(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Fetch document name
  useEffect(() => {
    if (!docId) return;
    fetch('/api/documents')
      .then(r => r.json())
      .then(({ documents }) => {
        const doc = documents?.find(d => d.id === docId);
        if (doc) setDocName(doc.file_name);
      })
      .catch(() => {});
  }, [docId]);

  const sendMessage = async (e) => {
    e?.preventDefault();
    const q = query.trim();
    if (!q || streaming) return;

    setQuery('');
    setStreaming(true);

    const userMsg     = { role: 'user', content: q, id: Date.now() };
    const assistantId = Date.now() + 1;
    setMessages(prev => [...prev, userMsg, { role: 'assistant', content: '', sources: [], id: assistantId, streaming: true }]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, documentId: docId }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Chat failed');
      }

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer    = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const event = JSON.parse(line.slice(6));
            if (event.type === 'token') {
              setMessages(prev => prev.map(m =>
                m.id === assistantId ? { ...m, content: m.content + event.content } : m
              ));
            }
            if (event.type === 'sources') {
              setMessages(prev => prev.map(m =>
                m.id === assistantId ? { ...m, sources: event.sources, streaming: false } : m
              ));
            }
            if (event.type === 'done') {
              setMessages(prev => prev.map(m =>
                m.id === assistantId ? { ...m, streaming: false } : m
              ));
            }
            if (event.type === 'error') throw new Error(event.message);
          } catch (_) {}
        }
      }
    } catch (err) {
      setMessages(prev => {
        const updated = [...prev];
        const lastIdx = updated.findLastIndex(m => m.role === 'assistant');
        if (lastIdx >= 0) updated[lastIdx] = { ...updated[lastIdx], content: `❌ ${err.message}`, streaming: false, isError: true };
        return updated;
      });
    } finally {
      setStreaming(false);
    }
  };

  return (
    <>
      <Head>
        <title>{docName} — DocRAG Chat</title>
        <meta name="description" content={`AI-powered chat with ${docName} using RAG and Groq.`} />
      </Head>

      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
        {/* Navbar */}
        <nav style={{
          borderBottom: '1px solid var(--glass-border)', padding: '0 20px', height: 64,
          display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0,
          background: 'rgba(10,14,26,0.9)', backdropFilter: 'blur(20px)', zIndex: 100,
        }}>
          <button className="btn btn-ghost" style={{ padding: '8px 12px', fontSize: 13 }}
            onClick={() => router.push('/documents')}>
            ← Documents
          </button>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              📄 {docName}
            </p>
          </div>
          <span className="badge badge-green">● Live</span>
        </nav>

        {/* Messages area */}
        <div className="messages-area" style={{ flex: 1, overflowY: 'auto', padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {messages.length === 0 && (
            <div style={{ textAlign: 'center', margin: 'auto', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 56, marginBottom: 16 }}>💬</div>
              <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
                Ask anything about this document
              </h2>
              <p style={{ fontSize: 14 }}>I'll find the most relevant sections and cite exact pages.</p>
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className="animate-fade-in" style={{
              display: 'flex', flexDirection: 'column',
              alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '100%',
            }}>
              <div style={{
                maxWidth: '80%', padding: '14px 18px',
                borderRadius: msg.role === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, var(--accent-1), var(--accent-2))'
                  : msg.isError ? 'rgba(239,68,68,0.1)' : 'var(--bg-800)',
                border: msg.role === 'assistant' ? '1px solid var(--glass-border)' : 'none',
                color: 'var(--text-primary)', fontSize: 14, lineHeight: 1.7, wordBreak: 'break-word',
              }}>
                {msg.content || (msg.streaming && <span style={{ color: 'var(--text-muted)' }}>Thinking…</span>)}
                {msg.streaming && <span className="cursor-blink" />}
              </div>

              {msg.role === 'assistant' && !msg.streaming && msg.sources?.length > 0 && (
                <div style={{ maxWidth: '80%', marginTop: 8 }}>
                  <ChunkSourceList sources={msg.sources} />
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div style={{
          padding: '16px 20px', borderTop: '1px solid var(--glass-border)',
          background: 'rgba(10,14,26,0.95)', flexShrink: 0,
        }}>
          <form onSubmit={sendMessage} style={{ display: 'flex', gap: 12, maxWidth: 900, margin: '0 auto' }}>
            <input
              id="chat-input"
              className="input"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Ask a question about this document…"
              disabled={streaming}
              style={{ flex: 1 }}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            />
            <button
              id="send-btn"
              type="submit"
              className="btn btn-primary"
              disabled={!query.trim() || streaming}
              style={{ flexShrink: 0, padding: '12px 20px' }}
            >
              {streaming ? (
                <span className="animate-spin" style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'block' }} />
              ) : '→'}
            </button>
          </form>
          <p style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
            Powered by Llama 3.3 via Groq · Sources cited from {docName}
          </p>
        </div>
      </div>
    </>
  );
}
