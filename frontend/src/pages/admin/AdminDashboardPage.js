import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../../layouts/AdminLayout';
import DashboardCard from '../../components/DashboardCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import { adminApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const res = await adminApi.getDashboard();
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Administrator Dashboard</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
            Live platform overview across users, companies, job postings, and applications.
          </p>
        </div>
        <Link to="/admin/analytics" className="btn btn-primary btn-sm">
          View Platform Analytics
        </Link>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : data && (
        <>
          <div className="metrics-row">
            <DashboardCard label="Total Job Seekers" value={data.metrics.total_job_seekers} />
            <DashboardCard label="Total Recruiters" value={data.metrics.total_recruiters} />
            <DashboardCard
              label="Total Companies"
              value={data.metrics.total_companies}
              subtitle={`${data.metrics.verified_companies} verified`}
            />
            <DashboardCard
              label="Active Job Postings"
              value={data.metrics.active_jobs}
              subtitle={`${data.metrics.total_jobs} total jobs`}
            />
            <DashboardCard label="Total Applications" value={data.metrics.total_applications} />
            <DashboardCard label="Selected Candidates" value={data.metrics.selected_candidates} />
            <DashboardCard label="Pending Reports" value={data.metrics.pending_reports} />
          </div>

          <div className="grid-2">
            <div className="panel panel-pad">
              <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Moderation Queues</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Verify pending company profiles</span>
                  <Link to="/admin/companies" className="btn btn-secondary btn-sm">Review Companies</Link>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Moderate reported job postings ({data.metrics.pending_reports} pending)</span>
                  <Link to="/admin/reports" className="btn btn-secondary btn-sm">Review Reports</Link>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Manage user and recruiter accounts</span>
                  <Link to="/admin/users" className="btn btn-secondary btn-sm">Manage Users</Link>
                </div>
              </div>
            </div>

            <div className="panel panel-pad">
              <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Selection Summary</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Total Applications</span>
                  <strong>{data.analytics.selection_statistics.total_applications}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Selected Candidates</span>
                  <strong>{data.analytics.selection_statistics.selected_candidates}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Selection Rate</span>
                  <strong>{data.analytics.selection_statistics.selection_rate_percent}%</strong>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
