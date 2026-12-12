import React, { useEffect, useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import { adminApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

export default function AdminCompaniesPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ count: 0, total_pages: 1, current_page: 1, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCompanies = async (activePage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: activePage };
      if (statusFilter) params.verification_status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await adminApi.getCompanies(params);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCompanies(page);
  }, [page, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleVerification = async (company, verificationStatus) => {
    setError('');
    try {
      const res = await adminApi.updateCompany(company.id, { verification_status: verificationStatus });
      setData((prev) => ({
        ...prev,
        results: prev.results.map((c) => (c.id === company.id ? res.data : c)),
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Company',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.name}</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{row.contact_email}</div>
        </div>
      ),
    },
    { key: 'industry', header: 'Industry' },
    { key: 'location', header: 'Location' },
    { key: 'total_jobs', header: 'Total Jobs' },
    { key: 'verification_status', header: 'Verification', render: (row) => <StatusBadge status={row.verification_status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          {row.verification_status !== 'VERIFIED' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleVerification(row, 'VERIFIED')}
            >
              Verify Company
            </button>
          )}
          {row.verification_status !== 'REJECTED' && (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              onClick={() => handleVerification(row, 'REJECTED')}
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
      <div style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Company Verification & Management</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Verify legitimate employer profiles so they appear in the public Verified Companies directory.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          loadCompanies(1);
        }}
        className="panel panel-pad"
        style={{ marginBottom: 18, display: 'flex', flexWrap: 'wrap', gap: 12 }}
      >
        <input
          type="text"
          className="form-control"
          style={{ flex: '1 1 240px' }}
          placeholder="Search company, industry, or location..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select"
          style={{ width: 190 }}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Verification States</option>
          <option value="PENDING">Pending</option>
          <option value="VERIFIED">Verified</option>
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
