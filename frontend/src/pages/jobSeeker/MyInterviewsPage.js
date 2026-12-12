import React, { useEffect, useState } from 'react';
import JobSeekerLayout from '../../layouts/JobSeekerLayout';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import { jobSeekerApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function MyInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadInterviews = async () => {
      setLoading(true);
      try {
        const res = await jobSeekerApi.getInterviews();
        if (active) setInterviews(res.data.results || []);
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadInterviews();
    return () => {
      active = false;
    };
  }, []);

  const columns = [
    { key: 'company_name', header: 'Company' },
    { key: 'job_title', header: 'Job Position' },
    {
      key: 'interview_date',
      header: 'Date & Time',
      render: (row) => `${formatDate(row.interview_date)} · ${row.interview_time?.slice(0, 5)}`,
    },
    { key: 'mode_display', header: 'Mode' },
    {
      key: 'meeting_link_or_location',
      header: 'Meeting Link / Location',
      render: (row) => {
        const val = row.meeting_link_or_location || '';
        return val.startsWith('http') ? (
          <a href={val} target="_blank" rel="noreferrer">{val}</a>
        ) : (
          <span>{val}</span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} label={row.status_display} />,
    },
  ];

  return (
    <JobSeekerLayout>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>My Interviews</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          View scheduled interview dates, modes, and instructions from recruiters.
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : interviews.length === 0 ? (
        <EmptyState
          title="No interviews scheduled yet"
          description="When a recruiter schedules an interview for your application, details will appear here."
        />
      ) : (
        <>
          <JobTable columns={columns} rows={interviews} />
          {interviews.some((i) => i.instructions) && (
            <div className="panel panel-pad" style={{ marginTop: 18 }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 10 }}>Interview Instructions</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {interviews.filter((i) => i.instructions).map((i) => (
                  <div key={i.id} style={{ paddingBottom: 10, borderBottom: '1px solid var(--border-color)' }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{i.job_title} — {i.company_name}</div>
                    <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 2 }}>{i.instructions}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </JobSeekerLayout>
  );
}
