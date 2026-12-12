import React from 'react';

export default function DashboardCard({ label, value, subtitle = '' }) {
  return (
    <div className="metric-box">
      <div className="metric-label">{label}</div>
      <div className="metric-value">{value ?? 0}</div>
      {subtitle && (
        <div style={{ marginTop: 4, fontSize: 12, color: 'var(--text-secondary)' }}>{subtitle}</div>
      )}
    </div>
  );
}
