import React from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';

const PIPELINE_STEPS = [
  { num: 1, label: 'PDF Uploaded',   sub: 'User uploads',     icon: '📄' },
  { num: 2, label: 'Text Extracted', sub: 'pdf-parse',        icon: '📝' },
  { num: 3, label: 'Chunked',        sub: '500 tokens + 75 overlap', icon: '✂️' },
  { num: 4, label: 'Embedded',       sub: 'Jina AI (1024 dims)', icon: '🧠' },
  { num: 5, label: 'Stored',         sub: 'pgvector IVFFLAT', icon: '🗄️' },
  { num: 6, label: 'Searched',       sub: 'Cosine top-5',     icon: '🔍' },
  { num: 7, label: 'Answered',       sub: 'Llama 3.3 + stream', icon: '✨' },
];

export default function HomePage() {
  const router = useRouter();

  return (
    <>
      <Head>
        <title>DocRAG — AI Chatbot with Document Intelligence</title>
        <meta name="description" content="Upload PDFs and chat with them using Llama AI, Jina embeddings, and pgvector similarity search." />
      </Head>

      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* ── Navbar ─────────────────────────────────────────── */}
        <nav style={{
          borderBottom: '1px solid var(--glass-border)',
          padding: '0 24px',
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backdropFilter: 'blur(20px)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          background: 'rgba(10,14,26,0.8)',
        }}>
          <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.5px' }}>
            <span className="gradient-text">DocRAG</span>
          </span>
          <button className="btn btn-ghost" style={{ fontSize: 13 }}
            onClick={() => router.push('/documents')}>
            My Documents
          </button>
        </nav>

        {/* ── Hero ────────────────────────────────────────────── */}
        <section className="container" style={{ paddingTop: 80, paddingBottom: 60, textAlign: 'center' }}>
          <div className="badge badge-indigo" style={{ marginBottom: 20 }}>🚀 RAG Pipeline</div>
          <h1 style={{ fontSize: 'clamp(36px,6vw,72px)', fontWeight: 800, lineHeight: 1.1, marginBottom: 20 }}>
            Chat with your
            <br />
            <span className="gradient-text">Documents</span>
          </h1>
          <p style={{ fontSize: 18, color: 'var(--text-secondary)', maxWidth: 560, margin: '0 auto 40px' }}>
            Upload any PDF. Get instant AI-powered answers with
            exact page citations — powered by Llama 3.3 + pgvector.
          </p>
          <button className="btn btn-primary" style={{ fontSize: 16, padding: '14px 32px' }}
            onClick={() => router.push('/documents')}>
            📄 Get Started — Upload a PDF →
          </button>
        </section>

        {/* ── RAG Pipeline Visualization ───────────────────────── */}
        <section className="container" style={{ paddingBottom: 80 }}>
          <h2 style={{ textAlign: 'center', fontSize: 24, fontWeight: 700, marginBottom: 40, color: 'var(--text-secondary)' }}>
            How it works
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
            {PIPELINE_STEPS.map((step, i) => (
              <div key={step.num} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="glass-card animate-fade-in" style={{
                  padding: '16px 20px',
                  minWidth: 130,
                  textAlign: 'center',
                  animationDelay: `${i * 0.07}s`,
                }}>
                  <div style={{ fontSize: 28, marginBottom: 6 }}>{step.icon}</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{step.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{step.sub}</div>
                </div>
                {i < PIPELINE_STEPS.length - 1 && (
                  <span style={{ color: 'var(--text-muted)', fontSize: 20 }}>→</span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── Feature grid ────────────────────────────────────── */}
        <section className="container" style={{ paddingBottom: 80 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
            {[
              { icon: '✂️', title: '500-token chunks + 75 overlap', desc: 'Sentence-aware splitting prevents mid-sentence breaks. Overlap preserves context at boundaries.' },
              { icon: '⚡', title: 'Batch embeddings (100/call)', desc: 'Jina AI jina-embeddings-v3 batched 100 texts per API call. 1M free tokens per day.' },
              { icon: '🗄️', title: 'pgvector IVFFLAT index', desc: 'Cosine similarity search in <200ms even with 50k+ chunks stored in Supabase.' },
              { icon: '📍', title: 'Clickable source citations', desc: 'Every answer shows exact file name + page number. Verify the source, never trust blindly.' },
              { icon: '🔒', title: 'User isolation', desc: 'Every query filters by user_id — documents are scoped to individual users.' },
              { icon: '🌊', title: 'Streaming responses (SSE)', desc: 'See the answer appear token-by-token. First token in <500ms via Groq Llama 3.3.' },
            ].map((f, i) => (
              <div key={i} className="glass-card animate-fade-in" style={{ padding: 24, animationDelay: `${i * 0.1}s` }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>{f.icon}</div>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>{f.title}</h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
