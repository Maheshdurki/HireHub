import React, { useEffect, useState } from 'react';
import RecruiterLayout from '../../layouts/RecruiterLayout';
import JobTable from '../../components/JobTable';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Modal from '../../components/Modal';
import FormInput from '../../components/FormInput';
import { recruiterApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function RecruiterInterviewsPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ status: 'SCHEDULED', interview_date: '', interview_time: '', meeting_link_or_location: '' });
  const [saving, setSaving] = useState(false);

  const loadInterviews = async () => {
    setLoading(true);
    try {
      const res = await recruiterApi.getInterviews();
      setInterviews(res.data.results || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInterviews();
  }, []);

  const openEdit = (item) => {
    setEditTarget(item);
    setEditForm({
      status: item.status,
      interview_date: item.interview_date,
      interview_time: item.interview_time?.slice(0, 5) || '10:00',
      meeting_link_or_location: item.meeting_link_or_location,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await recruiterApi.updateInterview(editTarget.id, editForm);
      setSuccess('Interview updated and candidate notified.');
      setEditTarget(null);
      loadInterviews();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'candidate_name', header: 'Candidate' },
    { key: 'job_title', header: 'Job Position' },
    {
      key: 'interview_date',
      header: 'Date & Time',
      render: (row) => `${formatDate(row.interview_date)} · ${row.interview_time?.slice(0, 5)}`,
    },
    { key: 'mode_display', header: 'Mode' },
    { key: 'meeting_link_or_location', header: 'Location / Link' },
    { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status} label={row.status_display} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(row)}>
          Update
        </button>
      ),
    },
  ];

  return (
    <RecruiterLayout>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Scheduled Interviews</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Manage candidate interview schedules. Schedule new interviews from Manage Applicants.
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : interviews.length === 0 ? (
        <EmptyState title="No interviews scheduled" description="Schedule an interview for any shortlisted candidate from Manage Applicants." />
      ) : (
        <JobTable columns={columns} rows={interviews} />
      )}

      <Modal isOpen={Boolean(editTarget)} title="Update Interview" onClose={() => setEditTarget(null)}>
        <form onSubmit={handleSave}>
          <div className="grid-2">
            <FormInput
              label="Date"
              name="interview_date"
              type="date"
              required
              value={editForm.interview_date}
              onChange={(e) => setEditForm((p) => ({ ...p, interview_date: e.target.value }))}
            />
            <FormInput
              label="Time"
              name="interview_time"
              type="time"
              required
              value={editForm.interview_time}
              onChange={(e) => setEditForm((p) => ({ ...p, interview_time: e.target.value }))}
            />
          </div>
          <FormInput
            label="Status"
            name="status"
            as="select"
            value={editForm.status}
            onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
            options={[
              { value: 'SCHEDULED', label: 'Scheduled' },
              { value: 'RESCHEDULED', label: 'Rescheduled' },
              { value: 'COMPLETED', label: 'Completed' },
              { value: 'CANCELLED', label: 'Cancelled' },
            ]}
          />
          <FormInput
            label="Meeting Link or Location"
            name="meeting_link_or_location"
            required
            value={editForm.meeting_link_or_location}
            onChange={(e) => setEditForm((p) => ({ ...p, meeting_link_or_location: e.target.value }))}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setEditTarget(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </RecruiterLayout>
  );
}
