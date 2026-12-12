import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bookmark, Building2, Flag, Globe, MapPin, Users } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import FormInput from '../../components/FormInput';
import useAuth from '../../hooks/useAuth';
import { jobSeekerApi, publicApi } from '../../services/hirehubApi';
import { formatDate, formatSalaryRange, getErrorMessage } from '../../utils/formatters';

export default function JobDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [applyOpen, setApplyOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [applying, setApplying] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportForm, setReportForm] = useState({ reason: '', details: '' });
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    let active = true;
    const loadJob = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await publicApi.getJobDetail(id);
        if (active) setJob(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Job posting not found.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadJob();
    return () => {
      active = false;
    };
  }, [id]);

  const handleApplyClick = () => {
    if (!isAuthenticated) {
      navigate(`/login?next=/jobs/${id}`);
      return;
    }
    if (user?.role !== 'JOB_SEEKER') {
      setError('Only job seeker accounts can submit job applications.');
      return;
    }
    setApplyOpen(true);
  };

  const handleConfirmApply = async (e) => {
    e.preventDefault();
    setApplying(true);
    setError('');
    setSuccessMsg('');
    try {
      await jobSeekerApi.applyJob(job.id, coverLetter);
      setJob((prev) => ({ ...prev, has_applied: true, application_status: 'APPLIED' }));
      setSuccessMsg('Your application has been submitted successfully.');
      setApplyOpen(false);
      setCoverLetter('');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to submit application.'));
      setApplyOpen(false);
    } finally {
      setApplying(false);
    }
  };

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      navigate(`/login?next=/jobs/${id}`);
      return;
    }
    try {
      await jobSeekerApi.saveJob(job.id, true);
      setJob((prev) => ({ ...prev, is_saved: !prev.is_saved }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    setReporting(true);
    setError('');
    try {
      await publicApi.reportJob(job.id, reportForm);
      setReportOpen(false);
      setReportForm({ reason: '', details: '' });
      setSuccessMsg('Report submitted for administrator review.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setReporting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="container section-block">
        <div style={{ marginBottom: 16 }}>
          <Link to="/jobs" style={{ fontSize: 13.5 }}>← Back to Job Listings</Link>
        </div>

        <ErrorMessage message={error} onDismiss={() => setError('')} />
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        {loading ? (
          <LoadingSpinner message="Loading job details..." />
        ) : !job ? (
          <div className="panel panel-pad">Job posting could not be loaded.</div>
        ) : (
          <div className="grid-3" style={{ gridTemplateColumns: '2fr 1fr', alignItems: 'start' }}>
            <div className="panel panel-pad">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', paddingBottom: 18, borderBottom: '1px solid var(--border-color)' }}>
                <div>
                  <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-main)' }}>{job.title}</h1>
                  <div style={{ marginTop: 6, fontSize: 15, fontWeight: 500, color: 'var(--navy)' }}>
                    {job.company_name}
                    {job.company_verified && (
                      <span className="badge badge-success" style={{ marginLeft: 8 }}>Verified Company</span>
                    )}
                  </div>
                  <div className="job-meta-list" style={{ marginTop: 12 }}>
                    <span className="job-meta-item"><MapPin size={14} /> {job.location}</span>
                    <span className="job-meta-item">{job.employment_type_display}</span>
                    <span className="job-meta-item">{job.experience_level_display}</span>
                    <span className="job-meta-item">{formatSalaryRange(job.salary_min, job.salary_max)}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {user?.role === 'JOB_SEEKER' && (
                    <button type="button" className="btn btn-secondary" onClick={handleToggleSave}>
                      <Bookmark size={15} />
                      {job.is_saved ? 'Saved' : 'Save Job'}
                    </button>
                  )}

                  {job.has_applied ? (
                    <StatusBadge status={job.application_status || 'APPLIED'} />
                  ) : job.is_expired ? (
                    <span className="badge badge-danger">Deadline Passed</span>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={handleApplyClick}>
                      Apply Now
                    </button>
                  )}
                </div>
              </div>

              <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Job Description</h2>
                  <p style={{ whiteSpace: 'pre-line', color: 'var(--text-main)', lineHeight: 1.7 }}>{job.description}</p>
                </div>

                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Responsibilities</h2>
                  <p style={{ whiteSpace: 'pre-line', color: 'var(--text-main)', lineHeight: 1.7 }}>{job.responsibilities}</p>
                </div>

                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Qualifications</h2>
                  <p style={{ whiteSpace: 'pre-line', color: 'var(--text-main)', lineHeight: 1.7 }}>{job.qualifications}</p>
                </div>

                {job.required_skills?.length > 0 && (
                  <div>
                    <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Required Skills</h2>
                    <div className="skill-tags">
                      {job.required_skills.map((skill) => (
                        <span key={skill} className="skill-tag">{skill}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="panel panel-pad">
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>Job Overview</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Posted Date</span>
                    <span>{formatDate(job.created_at)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Application Deadline</span>
                    <span>{formatDate(job.application_deadline)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Vacancies</span>
                    <span>{job.vacancies}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Min Experience</span>
                    <span>{job.experience_years_min}+ years</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Category</span>
                    <span>{job.category}</span>
                  </div>
                </div>
              </div>

              <div className="panel panel-pad">
                <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>About {job.company_name}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5, color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Building2 size={14} /> <span>{job.company_industry}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <MapPin size={14} /> <span>{job.company_location}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Users size={14} /> <span>{job.company_size} employees</span>
                  </div>
                  {job.company_website && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Globe size={14} />
                      <a href={job.company_website} target="_blank" rel="noreferrer">{job.company_website}</a>
                    </div>
                  )}
                </div>
                <p style={{ marginTop: 10, fontSize: 13.5, color: 'var(--text-main)', lineHeight: 1.6 }}>
                  {job.company_description}
                </p>
              </div>

              {isAuthenticated && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setReportOpen(true)}
                >
                  <Flag size={14} />
                  Report This Job
                </button>
              )}
            </div>
          </div>
        )}

        <Modal isOpen={applyOpen} title={`Apply for ${job?.title || ''}`} onClose={() => setApplyOpen(false)}>
          <form onSubmit={handleConfirmApply}>
            <div className="alert alert-info">
              Your uploaded profile PDF resume will be attached automatically to this application.
              Need to upload or update it first? <Link to="/job-seeker/resume">Manage Resume</Link>
            </div>
            <FormInput
              label="Cover Letter (Optional)"
              name="cover_letter"
              as="textarea"
              rows={5}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Briefly explain why your background fits this role..."
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setApplyOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={applying}>
                {applying ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={reportOpen} title="Report Job Posting" onClose={() => setReportOpen(false)}>
          <form onSubmit={handleSubmitReport}>
            <FormInput
              label="Reason"
              name="reason"
              required
              value={reportForm.reason}
              onChange={(e) => setReportForm((prev) => ({ ...prev, reason: e.target.value }))}
              placeholder="e.g. Misleading salary, suspicious contact request"
            />
            <FormInput
              label="Additional Details"
              name="details"
              as="textarea"
              value={reportForm.details}
              onChange={(e) => setReportForm((prev) => ({ ...prev, details: e.target.value }))}
              placeholder="Provide context for administrators..."
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setReportOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-danger" disabled={reporting}>
                {reporting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </PublicLayout>
  );
}
