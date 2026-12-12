import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../../layouts/PublicLayout';
import FormInput from '../../components/FormInput';
import ErrorMessage from '../../components/ErrorMessage';
import { authApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await authApi.forgotPassword(email);
      setResult(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="auth-wrapper">
        <div className="auth-card">
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Forgot Password</h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 20 }}>
            Enter your account email to receive password reset instructions.
          </p>

          <ErrorMessage message={error} onDismiss={() => setError('')} />

          {result && (
            <div className="alert alert-success">
              <div>{result.message}</div>
              {result.debug_reset_token && (
                <div style={{ marginTop: 8, fontSize: 12.5 }}>
                  Development Reset Link:{' '}
                  <Link to={`/reset-password?token=${encodeURIComponent(result.debug_reset_token)}`}>
                    Click here to reset password
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <FormInput
              label="Email Address"
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
            />
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Sending...' : 'Request Reset Link'}
            </button>
          </form>

          <div style={{ marginTop: 18, textAlign: 'center', fontSize: 13.5 }}>
            <Link to="/login">Back to Login</Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
