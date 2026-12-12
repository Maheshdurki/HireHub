import React from 'react';

export default function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
      <div
        style={{
          width: 28,
          height: 28,
          margin: '0 auto 10px',
          border: '3px solid var(--border-color)',
          borderTopColor: 'var(--navy)',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }}
      />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <span>{message}</span>
    </div>
  );
}
