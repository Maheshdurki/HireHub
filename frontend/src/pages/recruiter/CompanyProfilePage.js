import React, { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import RecruiterLayout from '../../layouts/RecruiterLayout';
import FormInput from '../../components/FormInput';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import { recruiterApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

const SIZE_OPTIONS = [
  { value: '1-10', label: '1-10 employees' },
  { value: '11-50', label: '11-50 employees' },
  { value: '51-200', label: '51-200 employees' },
  { value: '201-500', label: '201-500 employees' },
  { value: '501-1000', label: '501-1000 employees' },
  { value: '1000+', label: '1000+ employees' },
];

export default function CompanyProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [verificationStatus, setVerificationStatus] = useState('PENDING');
  const [logoUrl, setLogoUrl] = useState(null);
  const [logoFile, setLogoFile] = useState(null);

  const [form, setForm] = useState({
    name: '',
    website: '',
    industry: '',
    location: '',
    description: '',
    contact_email: '',
    company_size: '11-50',
  });

  useEffect(() => {
    let active = true;
    const loadCompany = async () => {
      setLoading(true);
      try {
        const res = await recruiterApi.getCompany();
        if (!active) return;
        const c = res.data.company;
        if (c) {
          setForm({
            name: c.name || '',
            website: c.website || '',
            industry: c.industry || '',
            location: c.location || '',
            description: c.description || '',
            contact_email: c.contact_email || '',
            company_size: c.company_size || '11-50',
          });
          setVerificationStatus(c.verification_status || 'PENDING');
          setLogoUrl(c.logo_url || null);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadCompany();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      let res;
      if (logoFile) {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => fd.append(k, v));
        fd.append('logo', logoFile);
        res = await recruiterApi.saveCompany(fd, true);
        setLogoFile(null);
      } else {
        res = await recruiterApi.saveCompany(form, false);
      }
      const c = res.data.company;
      setVerificationStatus(c.verification_status);
      setLogoUrl(c.logo_url || logoUrl);
      setSuccess(res.data.message || 'Company profile saved.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save company profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <RecruiterLayout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Company Profile</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
            Manage your employer details displayed to candidates.
          </p>
        </div>
        <StatusBadge status={verificationStatus} />
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : (
        <form onSubmit={handleSubmit} className="panel panel-pad">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22, paddingBottom: 16, borderBottom: '1px solid var(--border-color)' }}>
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={form.name}
                style={{ width: 60, height: 60, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border-color)' }}
              />
            ) : (
              <div style={{ width: 60, height: 60, borderRadius: 8, background: 'var(--navy-subtle)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Building2 size={24} />
              </div>
            )}
            <div>
              <label className="form-label" htmlFor="company_logo">Company Logo (PNG/JPG, max 2 MB)</label>
              <input
                id="company_logo"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>

          <div className="grid-2">
            <FormInput label="Company Name" name="name" required value={form.name} onChange={handleChange} placeholder="e.g. FinEdge Solutions" />
            <FormInput label="Industry" name="industry" required value={form.industry} onChange={handleChange} placeholder="e.g. FinTech / Software" />
          </div>

          <div className="grid-3">
            <FormInput label="Location" name="location" required value={form.location} onChange={handleChange} placeholder="e.g. Bengaluru" />
            <FormInput label="Contact Email" name="contact_email" type="email" required value={form.contact_email} onChange={handleChange} placeholder="careers@company.com" />
            <FormInput label="Company Size" name="company_size" as="select" value={form.company_size} onChange={handleChange} options={SIZE_OPTIONS} />
          </div>

          <FormInput label="Company Website" name="website" type="url" value={form.website} onChange={handleChange} placeholder="https://company.com" />
          <FormInput label="Company Description" name="description" as="textarea" rows={5} required value={form.description} onChange={handleChange} placeholder="Describe your company mission, products, and engineering culture..." />

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Company Profile'}
            </button>
          </div>
        </form>
      )}
    </RecruiterLayout>
  );
}
