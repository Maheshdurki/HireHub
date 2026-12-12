import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PublicLayout from '../../layouts/PublicLayout';
import FormInput from '../../components/FormInput';
import ErrorMessage from '../../components/ErrorMessage';
import useAuth from '../../hooks/useAuth';
import { getErrorMessage } from '../../utils/formatters';

export default function RegisterRecruiterPage() {
  const { registerRecruiter } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    designation: '',
    phone_number: '',
    company_name: '',
    industry: '',
    location: '',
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
      await registerRecruiter(form);
      navigate('/recruiter/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Recruiter registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="auth-wrapper">
        <div className="auth-card" style={{ maxWidth: 560 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Recruiter Registration</h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 20 }}>
            Register your employer account to publish jobs and manage candidates.
          </p>

          <ErrorMessage message={error} onDismiss={() => setError('')} />

          <form onSubmit={handleSubmit}>
            <div className="grid-2">
              <FormInput
                label="Full Name"
                name="full_name"
                required
                value={form.full_name}
                onChange={handleChange}
                placeholder="e.g. Ravi Kumar"
              />
              <FormInput
                label="Work Email"
                name="email"
                type="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="ravi@company.com"
              />
            </div>

            <div className="grid-2">
              <FormInput
                label="Designation"
                name="designation"
                value={form.designation}
                onChange={handleChange}
                placeholder="e.g. Talent Acquisition Lead"
              />
              <FormInput
                label="Phone Number"
                name="phone_number"
                value={form.phone_number}
                onChange={handleChange}
                placeholder="+91 9876543210"
              />
            </div>

            <FormInput
              label="Company Name"
              name="company_name"
              value={form.company_name}
              onChange={handleChange}
              placeholder="e.g. Acme Cloud Systems"
              hint="You can also complete full company details from your Recruiter Dashboard."
            />

            <div className="grid-2">
              <FormInput
                label="Industry"
                name="industry"
                value={form.industry}
                onChange={handleChange}
                placeholder="e.g. Software / FinTech"
              />
              <FormInput
                label="Company Location"
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="e.g. Hyderabad"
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
              {submitting ? 'Creating Account...' : 'Create Recruiter Account'}
            </button>
          </form>

          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-color)', fontSize: 13.5, color: 'var(--text-secondary)', textAlign: 'center' }}>
            Looking for a job? <Link to="/register/job-seeker">Register as Job Seeker</Link> ·{' '}
            <Link to="/login">Login</Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
