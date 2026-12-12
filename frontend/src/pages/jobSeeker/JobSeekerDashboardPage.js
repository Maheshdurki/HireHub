import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import JobSeekerLayout from '../../layouts/JobSeekerLayout';
import DashboardCard from '../../components/DashboardCard';
import JobCard from '../../components/JobCard';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import EmptyState from '../../components/EmptyState';
import useAuth from '../../hooks/useAuth';
import { jobSeekerApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function JobSeekerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const res = await jobSeekerApi.getDashboard();
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load dashboard.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleSave = async (job) => {
    try {
      await jobSeekerApi.saveJob(job.id, true);
      setData((prev) => ({
        ...prev,
        recommended_jobs: prev.recommended_jobs.map((j) =>
          j.id === job.id ? { ...j, is_saved: !j.is_saved } : j
        ),
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const appColumns = [
    { key: 'company_name', header: 'Company' },
    {
      key: 'job_title',
      header: 'Job Title',
      render: (row) => <Link to={`/jobs/${row.job_id}`}>{row.job_title}</Link>,
    },
    {
      key: 'applied_at',
      header: 'Applied Date',
      render: (row) => formatDate(row.applied_at),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} label={row.status_display} />,
    },
  ];

  return (
    <JobSeekerLayout>
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Welcome back, {user?.full_name}</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Track your job applications, interviews, and tailored opportunities.
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : data && (
        <>
          {!data.metrics.has_resume && (
            <div className="alert alert-warning" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <span>You have not uploaded a PDF resume yet. Upload one to apply for jobs.</span>
              <Link to="/job-seeker/resume" className="btn btn-primary btn-sm">Upload Resume</Link>
            </div>
          )}

          <div className="metrics-row">
            <DashboardCard label="Total Applications" value={data.metrics.total_applications} />
            <DashboardCard label="Under Review" value={data.metrics.under_review} />
            <DashboardCard label="Shortlisted" value={data.metrics.shortlisted} />
            <DashboardCard label="Upcoming Interviews" value={data.metrics.upcoming_interviews} />
          </div>

          <section style={{ marginBottom: 28 }}>
            <div className="section-header">
              <h2 className="section-title" style={{ fontSize: 17 }}>Recent Application Activity</h2>
              <Link to="/job-seeker/applications" className="btn btn-secondary btn-sm">
                View All
              </Link>
            </div>

            {data.recent_applications.length === 0 ? (
              <EmptyState
                title="No applications submitted yet"
                description="Explore open roles and submit your first application."
                action={<Link to="/job-seeker/find-jobs" className="btn btn-primary btn-sm">Find Jobs</Link>}
              />
            ) : (
              <JobTable columns={appColumns} rows={data.recent_applications} />
            )}
          </section>

          <section>
            <div className="section-header">
              <h2 className="section-title" style={{ fontSize: 17 }}>Recommended Jobs</h2>
              <Link to="/job-seeker/find-jobs" className="btn btn-secondary btn-sm">
                Browse All Jobs
              </Link>
            </div>

            {data.recommended_jobs.length === 0 ? (
              <EmptyState
                title="No open recommendations right now"
                description="Update your profile skills or browse all available jobs."
              />
            ) : (
              <div className="grid-2">
                {data.recommended_jobs.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    showSaveButton
                    onToggleSave={handleToggleSave}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </JobSeekerLayout>
  );
}
