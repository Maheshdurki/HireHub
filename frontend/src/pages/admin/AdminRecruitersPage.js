import React, { useEffect, useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import { adminApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

export default function AdminRecruitersPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ count: 0, total_pages: 1, current_page: 1, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRecruiters = async (activePage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: activePage };
      if (statusFilter) params.approval_status = statusFilter;
      const res = await adminApi.getRecruiters(params);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecruiters(page);
  }, [page, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleModerate = async (recruiter, nextStatus, deactivateUser = false) => {
    setError('');
    try {
      const res = await adminApi.moderateRecruiter(recruiter.id, {
        approval_status: nextStatus,
        deactivate_user: deactivateUser,
      });
      setData((prev) => ({
        ...prev,
        results: prev.results.map((r) => (r.id === recruiter.id ? res.data.recruiter : r)),
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const columns = [
    {
      key: 'full_name',
      header: 'Recruiter',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.full_name}</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{row.email}</div>
        </div>
      ),
    },
    { key: 'company_name', header: 'Company', render: (row) => row.company_name || 'Not set' },
    { key: 'designation', header: 'Designation', render: (row) => row.designation || '—' },
    { key: 'total_jobs', header: 'Jobs' },
    { key: 'approval_status', header: 'Status', render: (row) => <StatusBadge status={row.approval_status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          {row.approval_status !== 'APPROVED' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleModerate(row, 'APPROVED')}
            >
              Approve
            </button>
          )}
          {row.approval_status !== 'REJECTED' && (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              onClick={() => handleModerate(row, 'REJECTED', true)}
            >
              Reject
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Recruiter Management</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
            Approve legitimate recruiters or reject suspicious registrations.
          </p>
        </div>
        <select
          className="form-select"
          style={{ width: 190 }}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          <option value="APPROVED">Approved</option>
          <option value="PENDING">Pending</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          <JobTable columns={columns} rows={data.results} />
          <Pagination
            currentPage={data.current_page}
            totalPages={data.total_pages}
            totalCount={data.count}
            onPageChange={setPage}
          />
        </>
      )}
    </AdminLayout>
  );
}
