import React from 'react';

/**
 * ChatMessage — renders a single user or assistant message bubble.
 * Features: streaming cursor animation, source badge, error state.
 *
 * Props:
 *   role: 'user' | 'assistant'
 *   content: string
 *   streaming: boolean — show blinking cursor
 *   isError: boolean
 */
const ChatMessage = ({ role, content, streaming, isError }) => {
  const isUser = role === 'user';

  return (
    <div
      className="animate-fade-in"
      style={{
        display: 'flex',
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        maxWidth: '100%',
      }}
    >
      {/* Avatar for assistant */}
      {!isUser && (
        <div style={{
          width: 32, height: 32,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, flexShrink: 0, marginRight: 10, alignSelf: 'flex-start',
          marginTop: 2,
        }}>
          ✨
        </div>
      )}

      <div style={{
        maxWidth: '78%',
        padding: '13px 17px',
        borderRadius: isUser ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
        background: isUser
          ? 'linear-gradient(135deg, var(--accent-1), var(--accent-2))'
          : isError
          ? 'rgba(239,68,68,0.10)'
          : 'var(--bg-800)',
        border: !isUser ? `1px solid ${isError ? 'rgba(239,68,68,0.3)' : 'var(--glass-border)'}` : 'none',
        color: isError ? 'var(--danger)' : 'var(--text-primary)',
        fontSize: 14,
        lineHeight: 1.75,
        wordBreak: 'break-word',
        whiteSpace: 'pre-wrap',
      }}>
        {content || (streaming && (
          <span style={{ color: 'var(--text-muted)' }}>Thinking…</span>
        ))}
        {streaming && <span className="cursor-blink" />}
      </div>
    </div>
  );
};

export default ChatMessage;
