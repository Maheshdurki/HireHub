import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Download, Eye } from 'lucide-react';
import RecruiterLayout from '../../layouts/RecruiterLayout';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Modal from '../../components/Modal';
import FormInput from '../../components/FormInput';
import { recruiterApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

const STATUS_CHOICES = [
  { value: 'APPLIED', label: 'Applied' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'SHORTLISTED', label: 'Shortlisted' },
  { value: 'INTERVIEW_SCHEDULED', label: 'Interview Scheduled' },
  { value: 'SELECTED', label: 'Selected' },
  { value: 'REJECTED', label: 'Rejected' },
];

export default function ManageApplicantsPage() {
  const [searchParams] = useSearchParams();
  const [jobFilter, setJobFilter] = useState(searchParams.get('job_id') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [jobsList, setJobsList] = useState([]);
  const [data, setData] = useState({ count: 0, total_pages: 1, current_page: 1, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [statusModalTarget, setStatusModalTarget] = useState(null);
  const [statusForm, setStatusForm] = useState({ status: 'UNDER_REVIEW', recruiter_notes: '' });
  const [savingStatus, setSavingStatus] = useState(false);

  const [interviewTarget, setInterviewTarget] = useState(null);
  const [interviewForm, setInterviewForm] = useState({
    interview_date: '',
    interview_time: '10:00',
    mode: 'ONLINE',
    meeting_link_or_location: '',
    instructions: '',
  });
  const [scheduling, setScheduling] = useState(false);

  useEffect(() => {
    recruiterApi.getJobs({ page_size: 50 }).then((res) => setJobsList(res.data.results || [])).catch(() => {});
  }, []);

  const loadApplicants = async (activePage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: activePage };
      if (jobFilter) params.job_id = jobFilter;
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await recruiterApi.getApplicants(params);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplicants(page);
  }, [page, jobFilter, statusFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleDownloadResume = async (app) => {
    try {
      const res = await recruiterApi.downloadApplicantResume(app.id);
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', app.resume_original_filename || `${app.candidate_name}_resume.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to download candidate resume.'));
    }
  };

  const quickStatusUpdate = async (app, nextStatus) => {
    setError('');
    setSuccess('');
    try {
      const res = await recruiterApi.updateApplicationStatus(app.id, { status: nextStatus });
      setData((prev) => ({
        ...prev,
        results: prev.results.map((item) => (item.id === app.id ? res.data.application : item)),
      }));
      setSuccess(`Updated ${app.candidate_name} to ${res.data.application.status_display}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleStatusModalSave = async (e) => {
    e.preventDefault();
    if (!statusModalTarget) return;
    setSavingStatus(true);
    setError('');
    setSuccess('');
    try {
      const res = await recruiterApi.updateApplicationStatus(statusModalTarget.id, statusForm);
      setData((prev) => ({
        ...prev,
        results: prev.results.map((item) => (item.id === statusModalTarget.id ? res.data.application : item)),
      }));
      setSuccess('Application status updated.');
      setStatusModalTarget(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingStatus(false);
    }
  };

  const handleScheduleInterview = async (e) => {
    e.preventDefault();
    if (!interviewTarget) return;
    setScheduling(true);
    setError('');
    setSuccess('');
    try {
      await recruiterApi.scheduleInterview({
        application: interviewTarget.id,
        ...interviewForm,
      });
      setSuccess(`Interview scheduled for ${interviewTarget.candidate_name}. Candidate has been notified.`);
      setInterviewTarget(null);
      setInterviewForm({
        interview_date: '',
        interview_time: '10:00',
        mode: 'ONLINE',
        meeting_link_or_location: '',
        instructions: '',
      });
      loadApplicants(page);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to schedule interview.'));
    } finally {
      setScheduling(false);
    }
  };

  const columns = [
    {
      key: 'candidate_name',
      header: 'Candidate',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.candidate_name}</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{row.candidate_email}</div>
        </div>
      ),
    },
    { key: 'job_title', header: 'Job Applied' },
    { key: 'applied_at', header: 'Applied Date', render: (row) => formatDate(row.applied_at) },
    { key: 'experience_years', header: 'Experience', render: (row) => `${row.experience_years} yrs` },
    {
      key: 'skills',
      header: 'Skills',
      render: (row) => (row.skills?.length ? row.skills.slice(0, 4).join(', ') : '—'),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} label={row.status_display} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSelectedApplicant(row)}
          >
            <Eye size={13} /> Profile
          </button>

          {row.has_resume && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleDownloadResume(row)}
            >
              <Download size={13} /> Resume
            </button>
          )}

          {row.status !== 'SHORTLISTED' && row.status !== 'SELECTED' && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => quickStatusUpdate(row, 'SHORTLISTED')}
            >
              Shortlist
            </button>
          )}

          {row.status !== 'REJECTED' && (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              onClick={() => quickStatusUpdate(row, 'REJECTED')}
            >
              Reject
            </button>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setStatusModalTarget(row);
              setStatusForm({ status: row.status, recruiter_notes: row.recruiter_notes || '' });
            }}
          >
            Update Status
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setInterviewTarget(row)}
          >
            <Calendar size={13} /> Interview
          </button>
        </div>
      ),
    },
  ];

  return (
    <RecruiterLayout>
      <div style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Manage Applicants</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Review candidate profiles, download resumes, update hiring statuses, and schedule interviews.
        </p>
      </div>

      <div className="panel panel-pad" style={{ marginBottom: 18 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            loadApplicants(1);
          }}
          className="grid-4"
          style={{ alignItems: 'end', gap: 12 }}
        >
          <FormInput
            label="Search Candidate / Skill"
            name="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, email, or skill..."
          />
          <FormInput
            label="Filter by Job"
            name="jobFilter"
            as="select"
            value={jobFilter}
            onChange={(e) => {
              setJobFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'All My Jobs' },
              ...jobsList.map((j) => ({ value: String(j.id), label: j.title })),
            ]}
          />
          <FormInput
            label="Filter by Status"
            name="statusFilter"
            as="select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            options={[{ value: '', label: 'All Statuses' }, ...STATUS_CHOICES]}
          />
          <div className="form-group">
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
              Search Applicants
            </button>
          </div>
        </form>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : data.results.length === 0 ? (
        <EmptyState title="No applicants found" description="Try clearing filters or wait for candidates to apply." />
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
        isOpen={Boolean(selectedApplicant)}
        title={selectedApplicant ? `Candidate Profile: ${selectedApplicant.candidate_name}` : ''}
        onClose={() => setSelectedApplicant(null)}
      >
        {selectedApplicant && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14 }}>
            <div><strong>Email:</strong> {selectedApplicant.candidate_email}</div>
            <div><strong>Applied For:</strong> {selectedApplicant.job_title}</div>
            <div><strong>Location:</strong> {selectedApplicant.candidate_profile?.current_location || '—'}</div>
            <div><strong>Phone:</strong> {selectedApplicant.candidate_profile?.phone_number || '—'}</div>
            <div><strong>Headline:</strong> {selectedApplicant.candidate_profile?.headline || '—'}</div>
            <div><strong>Experience:</strong> {selectedApplicant.experience_years} years</div>
            <div>
              <strong>Skills:</strong>{' '}
              {selectedApplicant.skills?.length ? selectedApplicant.skills.join(', ') : '—'}
            </div>
            {selectedApplicant.candidate_profile?.summary && (
              <div>
                <strong>Summary:</strong>
                <p style={{ marginTop: 4, color: 'var(--text-secondary)' }}>{selectedApplicant.candidate_profile.summary}</p>
              </div>
            )}
            {selectedApplicant.cover_letter && (
              <div>
                <strong>Cover Letter:</strong>
                <p style={{ marginTop: 4, color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>
                  {selectedApplicant.cover_letter}
                </p>
              </div>
            )}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {selectedApplicant.candidate_profile?.linkedin_url && (
                <a href={selectedApplicant.candidate_profile.linkedin_url} target="_blank" rel="noreferrer">LinkedIn</a>
              )}
              {selectedApplicant.candidate_profile?.github_url && (
                <a href={selectedApplicant.candidate_profile.github_url} target="_blank" rel="noreferrer">GitHub</a>
              )}
              {selectedApplicant.candidate_profile?.portfolio_url && (
                <a href={selectedApplicant.candidate_profile.portfolio_url} target="_blank" rel="noreferrer">Portfolio</a>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(statusModalTarget)}
        title={`Update Status — ${statusModalTarget?.candidate_name || ''}`}
        onClose={() => setStatusModalTarget(null)}
      >
        <form onSubmit={handleStatusModalSave}>
          <FormInput
            label="Application Status"
            name="status"
            as="select"
            value={statusForm.status}
            onChange={(e) => setStatusForm((p) => ({ ...p, status: e.target.value }))}
            options={STATUS_CHOICES}
          />
          <FormInput
            label="Internal Recruiter Notes"
            name="recruiter_notes"
            as="textarea"
            value={statusForm.recruiter_notes}
            onChange={(e) => setStatusForm((p) => ({ ...p, recruiter_notes: e.target.value }))}
            placeholder="Optional evaluation notes..."
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStatusModalTarget(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={savingStatus}>
              {savingStatus ? 'Saving...' : 'Update Status'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(interviewTarget)}
        title={`Schedule Interview — ${interviewTarget?.candidate_name || ''}`}
        onClose={() => setInterviewTarget(null)}
      >
        <form onSubmit={handleScheduleInterview}>
          <div className="grid-2">
            <FormInput
              label="Interview Date"
              name="interview_date"
              type="date"
              required
              value={interviewForm.interview_date}
              onChange={(e) => setInterviewForm((p) => ({ ...p, interview_date: e.target.value }))}
            />
            <FormInput
              label="Interview Time"
              name="interview_time"
              type="time"
              required
              value={interviewForm.interview_time}
              onChange={(e) => setInterviewForm((p) => ({ ...p, interview_time: e.target.value }))}
            />
          </div>
          <FormInput
            label="Interview Mode"
            name="mode"
            as="select"
            value={interviewForm.mode}
            onChange={(e) => setInterviewForm((p) => ({ ...p, mode: e.target.value }))}
            options={[
              { value: 'ONLINE', label: 'Online Video Call' },
              { value: 'IN_PERSON', label: 'In-Person' },
              { value: 'PHONE', label: 'Phone Call' },
            ]}
          />
          <FormInput
            label="Meeting Link or Office Location"
            name="meeting_link_or_location"
            required
            value={interviewForm.meeting_link_or_location}
            onChange={(e) => setInterviewForm((p) => ({ ...p, meeting_link_or_location: e.target.value }))}
            placeholder="https://meet.google.com/... or Office Address"
          />
          <FormInput
            label="Instructions for Candidate"
            name="instructions"
            as="textarea"
            value={interviewForm.instructions}
            onChange={(e) => setInterviewForm((p) => ({ ...p, instructions: e.target.value }))}
            placeholder="Please join 5 minutes early..."
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setInterviewTarget(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={scheduling}>
              {scheduling ? 'Scheduling...' : 'Schedule Interview'}
            </button>
          </div>
        </form>
      </Modal>
    </RecruiterLayout>
  );
}
