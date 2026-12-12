import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PublicLayout from '../../layouts/PublicLayout';
import FormInput from '../../components/FormInput';
import ErrorMessage from '../../components/ErrorMessage';
import { authApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const res = await authApi.resetPassword({
        token,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      setSuccess(res.data.message);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to reset password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="auth-wrapper">
        <div className="auth-card">
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Reset Password</h1>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 20 }}>
            Set a new strong password for your HireHub account.
          </p>

          <ErrorMessage message={error} onDismiss={() => setError('')} />
          {success && (
            <div className="alert alert-success">
              {success} <Link to="/login">Proceed to Login</Link>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <FormInput
              label="Reset Token"
              name="token"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste reset token"
            />
            <FormInput
              label="New Password"
              name="new_password"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />
            <FormInput
              label="Confirm Password"
              name="confirm_password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
            />
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        </div>
      </div>
    </PublicLayout>
  );
}
