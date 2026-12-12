import React, { useEffect, useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import Modal from '../../components/Modal';
import useAuth from '../../hooks/useAuth';
import { adminApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ count: 0, total_pages: 1, current_page: 1, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profileUser, setProfileUser] = useState(null);

  const loadUsers = async (activePage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: activePage };
      if (search.trim()) params.search = search.trim();
      if (role) params.role = role;
      const res = await adminApi.getUsers(params);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers(page);
  }, [page, role]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleToggleActive = async (target) => {
    setError('');
    try {
      const res = await adminApi.updateUser(target.id, { is_active: !target.is_active });
      setData((prev) => ({
        ...prev,
        results: prev.results.map((u) => (u.id === target.id ? res.data : u)),
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const columns = [
    { key: 'full_name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (row) => <span className="badge badge-navy">{row.role}</span> },
    {
      key: 'is_active',
      header: 'Account Status',
      render: (row) => <StatusBadge status={row.is_active ? 'ACTIVE' : 'INACTIVE'} />,
    },
    { key: 'created_at', header: 'Joined', render: (row) => formatDate(row.created_at) },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setProfileUser(row)}>
            View Profile
          </button>
          {row.id !== currentUser?.id && (
            <button
              type="button"
              className={`btn btn-sm ${row.is_active ? 'btn-outline-danger' : 'btn-primary'}`}
              onClick={() => handleToggleActive(row)}
            >
              {row.is_active ? 'Deactivate' : 'Activate'}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>User Management</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Search platform accounts, view profile summaries, and activate or deactivate users.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          loadUsers(1);
        }}
        className="panel panel-pad"
        style={{ marginBottom: 18, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}
      >
        <input
          type="text"
          className="form-control"
          style={{ flex: '1 1 240px' }}
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select"
          style={{ width: 180 }}
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Roles</option>
          <option value="JOB_SEEKER">Job Seekers</option>
          <option value="RECRUITER">Recruiters</option>
          <option value="ADMIN">Administrators</option>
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

      <Modal
        isOpen={Boolean(profileUser)}
        title={profileUser ? `User Profile: ${profileUser.full_name}` : ''}
        onClose={() => setProfileUser(null)}
      >
        {profileUser && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14 }}>
            <div><strong>Email:</strong> {profileUser.email}</div>
            <div><strong>Role:</strong> {profileUser.role}</div>
            <div><strong>Active:</strong> {profileUser.is_active ? 'Yes' : 'No'}</div>
            <div><strong>Joined:</strong> {formatDate(profileUser.created_at)}</div>
            {profileUser.profile_summary && (
              <div style={{ marginTop: 8, padding: 12, background: 'var(--bg-primary)', borderRadius: 6 }}>
                {Object.entries(profileUser.profile_summary).map(([k, v]) => (
                  <div key={k} style={{ marginBottom: 4 }}>
                    <strong style={{ textTransform: 'capitalize' }}>{k.replace(/_/g, ' ')}:</strong>{' '}
                    {typeof v === 'boolean' ? (v ? 'Yes' : 'No') : (v ?? '—')}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
