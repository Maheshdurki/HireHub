import React, { useEffect, useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmationDialog from '../../components/ConfirmationDialog';
import { adminApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function AdminJobsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ count: 0, total_pages: 1, current_page: 1, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadJobs = async (activePage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: activePage };
      if (search.trim()) params.search = search.trim();
      const res = await adminApi.getJobs(params);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadJobs(page);
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleToggleActive = async (job) => {
    try {
      const res = await adminApi.updateJob(job.id, { is_active: !job.is_active, is_approved: !job.is_active });
      setData((prev) => ({
        ...prev,
        results: prev.results.map((j) => (j.id === job.id ? res.data : j)),
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteJob(deleteTarget.id);
      setDeleteTarget(null);
      loadJobs(page);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'title', header: 'Job Title' },
    { key: 'company_name', header: 'Company' },
    { key: 'location', header: 'Location' },
    { key: 'total_applicants', header: 'Applicants' },
    { key: 'application_deadline', header: 'Deadline', render: (row) => formatDate(row.application_deadline) },
    {
      key: 'is_active',
      header: 'Moderation',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <StatusBadge status={row.status} />
          <StatusBadge status={row.is_active && row.is_approved ? 'ACTIVE' : 'INACTIVE'} />
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => handleToggleActive(row)}
          >
            {row.is_active ? 'Deactivate' : 'Activate'}
          </button>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => setDeleteTarget(row)}
          >
            Remove
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Job Postings Management</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Moderate, activate/deactivate, or remove inappropriate job postings.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          loadJobs(1);
        }}
        className="panel panel-pad"
        style={{ marginBottom: 18, display: 'flex', gap: 12 }}
      >
        <input
          type="text"
          className="form-control"
          placeholder="Search job title, company, or location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">Search</button>
      </form>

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

      <ConfirmationDialog
        isOpen={Boolean(deleteTarget)}
        title="Remove Job Posting"
        message={`Permanently remove "${deleteTarget?.title}" by ${deleteTarget?.company_name}?`}
        confirmLabel="Remove Job"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
