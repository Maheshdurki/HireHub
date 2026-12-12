import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import PublicLayout from '../../layouts/PublicLayout';
import FormInput from '../../components/FormInput';
import ErrorMessage from '../../components/ErrorMessage';
import useAuth from '../../hooks/useAuth';
import { getErrorMessage } from '../../utils/formatters';

export default function LoginPage() {
  const { login, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const nextUrl = new URLSearchParams(location.search).get('next');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const loggedUser = await login(form);
      if (nextUrl) {
        navigate(nextUrl);
      } else {
        navigate(getDashboardPath(loggedUser.role));
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="auth-wrapper">
        <div className="auth-card">
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Sign in to HireHub</h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 20 }}>
            Access your job seeker, recruiter, or administrator account.
          </p>

          <ErrorMessage message={error} onDismiss={() => setError('')} />

          <form onSubmit={handleSubmit}>
            <FormInput
              label="Email Address"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="name@example.com"
            />

            <FormInput
              label="Password"
              name="password"
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              placeholder="Enter your password"
            />

            <div style={{ textAlign: 'right', marginBottom: 16 }}>
              <Link to="/forgot-password" style={{ fontSize: 13 }}>Forgot password?</Link>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Signing in...' : 'Login'}
            </button>
          </form>

          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-color)', fontSize: 13.5, color: 'var(--text-secondary)', textAlign: 'center' }}>
            New to HireHub?{' '}
            <Link to="/register/job-seeker">Register as Job Seeker</Link> or{' '}
            <Link to="/register/recruiter">Register as Recruiter</Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
