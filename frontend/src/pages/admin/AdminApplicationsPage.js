import React, { useEffect, useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import { adminApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function AdminApplicationsPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ count: 0, total_pages: 1, current_page: 1, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApplications = async (activePage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: activePage };
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await adminApi.getApplications(params);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications(page);
  }, [page, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const columns = [
    { key: 'candidate_name', header: 'Candidate' },
    { key: 'candidate_email', header: 'Email' },
    { key: 'company_name', header: 'Company' },
    { key: 'job_title', header: 'Job Title' },
    { key: 'applied_at', header: 'Applied Date', render: (row) => formatDate(row.applied_at) },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} label={row.status_display} /> },
  ];

  return (
    <AdminLayout>
      <div style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Application Monitoring</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Read-only oversight of candidate applications across companies and roles.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          loadApplications(1);
        }}
        className="panel panel-pad"
        style={{ marginBottom: 18, display: 'flex', flexWrap: 'wrap', gap: 12 }}
      >
        <input
          type="text"
          className="form-control"
          style={{ flex: '1 1 240px' }}
          placeholder="Search candidate, job title, or company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select"
          style={{ width: 200 }}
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
    </AdminLayout>
  );
}
