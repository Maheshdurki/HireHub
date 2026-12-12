import React from 'react';

export default function EmptyState({ title = 'No records found', description = '', action = null }) {
  return (
    <div className="panel panel-pad" style={{ textAlign: 'center', padding: '40px 20px' }}>
      <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-main)' }}>{title}</h3>
      {description && (
        <p style={{ marginTop: 6, fontSize: 14, color: 'var(--text-secondary)' }}>{description}</p>
      )}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}
