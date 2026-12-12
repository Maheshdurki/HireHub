import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import JobSeekerLayout from '../../layouts/JobSeekerLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import FormInput from '../../components/FormInput';
import { jobSeekerApi } from '../../services/hirehubApi';
import { formatDate, formatSalaryRange, getErrorMessage } from '../../utils/formatters';

export default function SavedJobsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [applyJob, setApplyJob] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [applying, setApplying] = useState(false);

  const loadSaved = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await jobSeekerApi.getSavedJobs();
      setItems(res.data.results || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSaved();
  }, []);

  const handleRemove = async (jobId) => {
    try {
      await jobSeekerApi.unsaveJob(jobId);
      setItems((prev) => prev.filter((item) => item.job.id !== jobId));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    if (!applyJob) return;
    setApplying(true);
    setError('');
    setSuccess('');
    try {
      await jobSeekerApi.applyJob(applyJob.id, coverLetter);
      setSuccess(`Applied to "${applyJob.title}" successfully.`);
      setItems((prev) =>
        prev.map((item) =>
          item.job.id === applyJob.id
            ? { ...item, job: { ...item.job, has_applied: true, application_status: 'APPLIED' } }
            : item
        )
      );
      setApplyJob(null);
      setCoverLetter('');
    } catch (err) {
      setError(getErrorMessage(err));
      setApplyJob(null);
    } finally {
      setApplying(false);
    }
  };

  return (
    <JobSeekerLayout>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Saved Jobs</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Review your bookmarked openings and apply directly.
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState
          title="No saved jobs"
          description="Save jobs while browsing so you can review and apply later."
          action={<Link to="/job-seeker/find-jobs" className="btn btn-primary btn-sm">Find Jobs</Link>}
        />
      ) : (
        <div className="grid-2">
          {items.map(({ id, job }) => (
            <div key={id} className="job-card">
              <div className="job-card-top">
                <div>
                  <Link to={`/jobs/${job.id}`} className="job-title">{job.title}</Link>
                  <div className="job-company">{job.company_name}</div>
                </div>
                {job.has_applied && <StatusBadge status={job.application_status || 'APPLIED'} />}
              </div>

              <div className="job-meta-list">
                <span>{job.location}</span>
                <span>{job.employment_type_display}</span>
                <span>{formatSalaryRange(job.salary_min, job.salary_max)}</span>
              </div>

              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                Deadline: {formatDate(job.application_deadline)}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  onClick={() => handleRemove(job.id)}
                >
                  <Trash2 size={14} /> Remove
                </button>

                <div style={{ display: 'flex', gap: 8 }}>
                  <Link to={`/jobs/${job.id}`} className="btn btn-secondary btn-sm">Details</Link>
                  {!job.has_applied && !job.is_expired && (
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => setApplyJob(job)}>
                      Apply Now
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={Boolean(applyJob)} title={`Apply for ${applyJob?.title || ''}`} onClose={() => setApplyJob(null)}>
        <form onSubmit={handleApply}>
          <FormInput
            label="Cover Letter (Optional)"
            name="cover_letter"
            as="textarea"
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
            placeholder="Briefly share your relevant experience..."
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setApplyJob(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={applying}>
              {applying ? 'Applying...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </Modal>
    </JobSeekerLayout>
  );
}
