import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import RecruiterLayout from '../../layouts/RecruiterLayout';
import DashboardCard from '../../components/DashboardCard';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import EmptyState from '../../components/EmptyState';
import { recruiterApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function RecruiterDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const res = await recruiterApi.getDashboard();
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

  const appColumns = [
    { key: 'candidate_name', header: 'Candidate' },
    { key: 'job_title', header: 'Job Title' },
    { key: 'applied_at', header: 'Applied Date', render: (row) => formatDate(row.applied_at) },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} label={row.status_display} /> },
  ];

  const jobColumns = [
    { key: 'title', header: 'Job Title' },
    { key: 'location', header: 'Location' },
    { key: 'total_applicants', header: 'Applicants' },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <RecruiterLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Recruiter Dashboard</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
            Overview of active vacancies, candidate applications, and scheduled interviews.
          </p>
        </div>
        <Link to="/recruiter/post-job" className="btn btn-primary">
          Post a New Job
        </Link>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : data && (
        <>
          {!data.company && (
            <div className="alert alert-warning" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <span>Complete your Company Profile before posting job vacancies.</span>
              <Link to="/recruiter/company" className="btn btn-primary btn-sm">Setup Company Profile</Link>
            </div>
          )}

          {data.company && !data.company.is_verified && (
            <div className="alert alert-info">
              Your company <strong>{data.company.name}</strong> is currently{' '}
              <strong>{data.company.verification_status}</strong> administrator verification. Verified companies appear in the public Verified Companies directory.
            </div>
          )}

          <div className="metrics-row">
            <DashboardCard label="Active Job Postings" value={data.metrics.active_jobs} />
            <DashboardCard label="Total Applicants" value={data.metrics.total_applicants} />
            <DashboardCard label="Shortlisted Candidates" value={data.metrics.shortlisted_candidates} />
            <DashboardCard label="Interviews Scheduled" value={data.metrics.interviews_scheduled} />
          </div>

          <section style={{ marginBottom: 28 }}>
            <div className="section-header">
              <h2 className="section-title" style={{ fontSize: 17 }}>Recent Applications</h2>
              <Link to="/recruiter/applicants" className="btn btn-secondary btn-sm">Manage Applicants</Link>
            </div>
            {data.recent_applications.length === 0 ? (
              <EmptyState title="No applications received yet" description="Applications for your job postings will appear here." />
            ) : (
              <JobTable columns={appColumns} rows={data.recent_applications} />
            )}
          </section>

          <section>
            <div className="section-header">
              <h2 className="section-title" style={{ fontSize: 17 }}>Recently Posted Jobs</h2>
              <Link to="/recruiter/jobs" className="btn btn-secondary btn-sm">Manage Jobs</Link>
            </div>
            {data.recent_jobs.length === 0 ? (
              <EmptyState
                title="No jobs posted yet"
                description="Publish your first job opening to start receiving applications."
                action={<Link to="/recruiter/post-job" className="btn btn-primary btn-sm">Post a Job</Link>}
              />
            ) : (
              <JobTable columns={jobColumns} rows={data.recent_jobs} />
            )}
          </section>
        </>
      )}
    </RecruiterLayout>
  );
}
