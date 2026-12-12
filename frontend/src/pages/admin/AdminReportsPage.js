import React, { useEffect, useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import { adminApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function AdminReportsPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getReports();
      setReports(res.data.results || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleAction = async (report, nextStatus, deactivateJob = false) => {
    setError('');
    try {
      const res = await adminApi.updateReport(report.id, {
        status: nextStatus,
        deactivate_job: deactivateJob,
      });
      setReports((prev) => prev.map((r) => (r.id === report.id ? res.data : r)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const columns = [
    { key: 'job_title', header: 'Reported Job' },
    { key: 'company_name', header: 'Company' },
    { key: 'reported_by_email', header: 'Reported By' },
    { key: 'reason', header: 'Reason' },
    { key: 'created_at', header: 'Date', render: (row) => formatDate(row.created_at) },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => handleAction(row, 'RESOLVED', true)}
          >
            Resolve & Deactivate Job
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => handleAction(row, 'DISMISSED', false)}
          >
            Dismiss
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Reported Content</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Review job posting reports submitted by platform users.
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : reports.length === 0 ? (
        <EmptyState title="No job reports found" description="Reported job postings will appear here for review." />
      ) : (
        <JobTable columns={columns} rows={reports} />
      )}
    </AdminLayout>
  );
}
