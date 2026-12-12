import React, { useEffect, useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import { adminApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

function BarList({ title, items, labelKey, valueKey }) {
  const maxVal = Math.max(...items.map((i) => i[valueKey] || 0), 1);
  return (
    <div className="panel panel-pad">
      <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>{title}</h2>
      {items.length === 0 ? (
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>No data available yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map((item, idx) => (
            <div key={idx}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 4 }}>
                <span>{item[labelKey]}</span>
                <strong>{item[valueKey]}</strong>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${Math.round(((item[valueKey] || 0) / maxVal) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi
      .getDashboard()
      .then((res) => {
        if (active) setAnalytics(res.data.analytics);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminLayout>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Platform Analytics</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Real-time reports aggregated directly from MySQL records.
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : analytics && (
        <div className="grid-2">
          <BarList
            title="Monthly Job Postings"
            items={analytics.monthly_jobs}
            labelKey="month"
            valueKey="count"
          />
          <BarList
            title="Monthly Applications"
            items={analytics.monthly_applications}
            labelKey="month"
            valueKey="count"
          />
          <BarList
            title="Company-wise Job Postings"
            items={analytics.company_job_postings}
            labelKey="name"
            valueKey="job_count"
          />
          <BarList
            title="Application Status Distribution"
            items={analytics.application_status_distribution}
            labelKey="label"
            valueKey="count"
          />
        </div>
      )}
    </AdminLayout>
  );
}
