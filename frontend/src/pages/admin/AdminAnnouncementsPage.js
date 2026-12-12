import React, { useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import FormInput from '../../components/FormInput';
import ErrorMessage from '../../components/ErrorMessage';
import { adminApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

export default function AdminAnnouncementsPage() {
  const [form, setForm] = useState({ title: '', message: '', target_role: 'ALL' });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.sendAnnouncement(form);
      setSuccess(res.data.message);
      setForm({ title: '', message: '', target_role: 'ALL' });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <AdminLayout>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Platform Announcements</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Send an announcement notification to active platform users.
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit} className="panel panel-pad" style={{ maxWidth: 640 }}>
        <FormInput
          label="Audience"
          name="target_role"
          as="select"
          value={form.target_role}
          onChange={(e) => setForm((p) => ({ ...p, target_role: e.target.value }))}
          options={[
            { value: 'ALL', label: 'All Active Users' },
            { value: 'JOB_SEEKER', label: 'Job Seekers Only' },
            { value: 'RECRUITER', label: 'Recruiters Only' },
          ]}
        />
        <FormInput
          label="Announcement Title"
          name="title"
          required
          value={form.title}
          onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          placeholder="e.g. Scheduled Platform Maintenance"
        />
        <FormInput
          label="Message"
          name="message"
          as="textarea"
          rows={5}
          required
          value={form.message}
          onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
          placeholder="Write your announcement message..."
        />
        <button type="submit" className="btn btn-primary" disabled={sending}>
          {sending ? 'Sending...' : 'Send Announcement'}
        </button>
      </form>
    </AdminLayout>
  );
}
