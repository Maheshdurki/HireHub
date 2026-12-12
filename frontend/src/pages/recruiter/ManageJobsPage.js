import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import RecruiterLayout from '../../layouts/RecruiterLayout';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmationDialog from '../../components/ConfirmationDialog';
import { recruiterApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function ManageJobsPage() {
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
      const res = await recruiterApi.getJobs({ page: activePage });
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

  const handleToggleStatus = async (job) => {
    const nextStatus = job.status === 'PUBLISHED' ? 'CLOSED' : 'PUBLISHED';
    try {
      await recruiterApi.updateJob(job.id, { status: nextStatus });
      setData((prev) => ({
        ...prev,
        results: prev.results.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j)),
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await recruiterApi.deleteJob(deleteTarget.id);
      setDeleteTarget(null);
      loadJobs(page);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'title',
      header: 'Job Title',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.title}</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{row.employment_type_display}</div>
        </div>
      ),
    },
    { key: 'location', header: 'Location' },
    { key: 'created_at', header: 'Posted Date', render: (row) => formatDate(row.created_at) },
    {
      key: 'total_applicants',
      header: 'Total Applicants',
      render: (row) => (
        <Link to={`/recruiter/applicants?job_id=${row.id}`}>
          {row.total_applicants} {row.total_applicants === 1 ? 'applicant' : 'applicants'}
        </Link>
      ),
    },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Link to={`/recruiter/jobs/${row.id}/edit`} className="btn btn-secondary btn-sm">
            Edit
          </Link>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => handleToggleStatus(row)}
          >
            {row.status === 'PUBLISHED' ? 'Close' : 'Publish'}
          </button>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => setDeleteTarget(row)}
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <RecruiterLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Manage Jobs</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
            Edit, publish, close, or remove your company job postings.
          </p>
        </div>
        <Link to="/recruiter/post-job" className="btn btn-primary">
          Post a New Job
        </Link>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : data.results.length === 0 ? (
        <EmptyState
          title="No job postings yet"
          description="Create your first job vacancy to start hiring."
          action={<Link to="/recruiter/post-job" className="btn btn-primary btn-sm">Post a Job</Link>}
        />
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
        title="Delete Job Posting"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? All associated applications will also be removed.`}
        confirmLabel="Delete Job"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </RecruiterLayout>
  );
}
