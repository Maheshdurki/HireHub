import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import JobSeekerLayout from '../../layouts/JobSeekerLayout';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import { jobSeekerApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function MyApplicationsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ count: 0, total_pages: 1, current_page: 1, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApplications = async (activePage = page, statusVal = statusFilter) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: activePage };
      if (statusVal) params.status = statusVal;
      const res = await jobSeekerApi.getApplications(params);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications(page, statusFilter);
  }, [page, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const columns = [
    { key: 'company_name', header: 'Company' },
    {
      key: 'job_title',
      header: 'Job Title',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 500 }}>{row.job_title}</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{row.location} · {row.employment_type}</div>
        </div>
      ),
    },
    {
      key: 'applied_at',
      header: 'Applied Date',
      render: (row) => formatDate(row.applied_at),
    },
    {
      key: 'status',
      header: 'Application Status',
      render: (row) => <StatusBadge status={row.status} label={row.status_display} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Link to={`/jobs/${row.job_id}`} className="btn btn-secondary btn-sm">
          View Details
        </Link>
      ),
    },
  ];

  return (
    <JobSeekerLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>My Applications</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
            Track every job you have applied for and its current hiring stage.
          </p>
        </div>

        <select
          className="form-select"
          style={{ width: 210 }}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          <option value="APPLIED">Applied</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="SHORTLISTED">Shortlisted</option>
          <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
          <option value="SELECTED">Selected</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : data.results.length === 0 ? (
        <EmptyState
          title="No applications found"
          description="You haven't applied to any jobs matching this filter yet."
          action={<Link to="/job-seeker/find-jobs" className="btn btn-primary btn-sm">Explore Jobs</Link>}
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
    </JobSeekerLayout>
  );
}
