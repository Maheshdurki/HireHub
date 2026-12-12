import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PublicLayout from '../../layouts/PublicLayout';
import FormInput from '../../components/FormInput';
import ErrorMessage from '../../components/ErrorMessage';
import useAuth from '../../hooks/useAuth';
import { getErrorMessage } from '../../utils/formatters';

export default function RegisterJobSeekerPage() {
  const { registerJobSeeker } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    current_location: '',
    headline: '',
    password: '',
    confirm_password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await registerJobSeeker(form);
      navigate('/job-seeker/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="auth-wrapper">
        <div className="auth-card" style={{ maxWidth: 520 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Job Seeker Registration</h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 20 }}>
            Create your candidate account to search and apply for jobs.
          </p>

          <ErrorMessage message={error} onDismiss={() => setError('')} />

          <form onSubmit={handleSubmit}>
            <FormInput
              label="Full Name"
              name="full_name"
              required
              value={form.full_name}
              onChange={handleChange}
              placeholder="e.g. Asha Verma"
            />
            <FormInput
              label="Email Address"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="asha@example.com"
            />
            <div className="grid-2">
              <FormInput
                label="Current Location"
                name="current_location"
                value={form.current_location}
                onChange={handleChange}
                placeholder="e.g. Bengaluru"
              />
              <FormInput
                label="Professional Headline"
                name="headline"
                value={form.headline}
                onChange={handleChange}
                placeholder="e.g. Software Engineer"
              />
            </div>
            <div className="grid-2">
              <FormInput
                label="Password"
                name="password"
                type="password"
                required
                value={form.password}
                onChange={handleChange}
                placeholder="Minimum 8 characters"
              />
              <FormInput
                label="Confirm Password"
                name="confirm_password"
                type="password"
                required
                value={form.confirm_password}
                onChange={handleChange}
                placeholder="Re-enter password"
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Creating Account...' : 'Create Job Seeker Account'}
            </button>
          </form>

          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-color)', fontSize: 13.5, color: 'var(--text-secondary)', textAlign: 'center' }}>
            Hiring for a company? <Link to="/register/recruiter">Register as Recruiter</Link> ·{' '}
            <Link to="/login">Login</Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
