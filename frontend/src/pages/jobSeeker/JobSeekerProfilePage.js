import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import JobSeekerLayout from '../../layouts/JobSeekerLayout';
import FormInput from '../../components/FormInput';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import useAuth from '../../hooks/useAuth';
import { jobSeekerApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

export default function JobSeekerProfilePage() {
  const { refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    current_location: '',
    headline: '',
    summary: '',
    experience_years: 0,
    skillsText: '',
    linkedin_url: '',
    github_url: '',
    portfolio_url: '',
    education: [],
    work_experience: [],
  });
  const [pictureUrl, setPictureUrl] = useState(null);
  const [pictureFile, setPictureFile] = useState(null);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setLoading(true);
      try {
        const res = await jobSeekerApi.getProfile();
        if (!active) return;
        const p = res.data;
        setForm({
          full_name: p.full_name || '',
          email: p.email || '',
          phone_number: p.phone_number || '',
          current_location: p.current_location || '',
          headline: p.headline || '',
          summary: p.summary || '',
          experience_years: p.experience_years ?? 0,
          skillsText: (p.technical_skills || []).join(', '),
          linkedin_url: p.linkedin_url || '',
          github_url: p.github_url || '',
          portfolio_url: p.portfolio_url || '',
          education: Array.isArray(p.education) ? p.education : [],
          work_experience: Array.isArray(p.work_experience) ? p.work_experience : [],
        });
        setPictureUrl(p.profile_picture_url || null);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Failed to load profile.'));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const addEducation = () => {
    setForm((prev) => ({
      ...prev,
      education: [...prev.education, { degree: '', institution: '', year: '' }],
    }));
  };

  const updateEducation = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      education: prev.education.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  const removeEducation = (idx) => {
    setForm((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== idx),
    }));
  };

  const addExperience = () => {
    setForm((prev) => ({
      ...prev,
      work_experience: [...prev.work_experience, { role: '', company: '', duration: '', description: '' }],
    }));
  };

  const updateExperience = (idx, field, val) => {
    setForm((prev) => ({
      ...prev,
      work_experience: prev.work_experience.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  const removeExperience = (idx) => {
    setForm((prev) => ({
      ...prev,
      work_experience: prev.work_experience.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    const skillsArray = form.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      let res;
      if (pictureFile) {
        const fd = new FormData();
        fd.append('full_name', form.full_name);
        fd.append('phone_number', form.phone_number);
        fd.append('current_location', form.current_location);
        fd.append('headline', form.headline);
        fd.append('summary', form.summary);
        fd.append('experience_years', String(Number(form.experience_years) || 0));
        fd.append('linkedin_url', form.linkedin_url);
        fd.append('github_url', form.github_url);
        fd.append('portfolio_url', form.portfolio_url);
        fd.append('education', JSON.stringify(form.education));
        fd.append('work_experience', JSON.stringify(form.work_experience));
        skillsArray.forEach((skill) => fd.append('technical_skills', skill));
        fd.append('profile_picture', pictureFile);
        res = await jobSeekerApi.updateProfile(fd, true);
        setPictureFile(null);
      } else {
        res = await jobSeekerApi.updateProfile({
          full_name: form.full_name,
          phone_number: form.phone_number,
          current_location: form.current_location,
          headline: form.headline,
          summary: form.summary,
          experience_years: Number(form.experience_years) || 0,
          technical_skills: skillsArray,
          linkedin_url: form.linkedin_url,
          github_url: form.github_url,
          portfolio_url: form.portfolio_url,
          education: form.education,
          work_experience: form.work_experience,
        });
      }
      setPictureUrl(res.data.profile_picture_url || pictureUrl);
      await refreshUser();
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <JobSeekerLayout>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>My Profile</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Keep your professional details up to date for recruiters.
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : (
        <form onSubmit={handleSubmit} className="panel panel-pad">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22, paddingBottom: 16, borderBottom: '1px solid var(--border-color)' }}>
            {pictureUrl ? (
              <img
                src={pictureUrl}
                alt={form.full_name}
                style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)' }}
              />
            ) : (
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--navy-subtle)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 20 }}>
                {(form.full_name || 'U')[0].toUpperCase()}
              </div>
            )}
            <div>
              <label className="form-label" htmlFor="profile_picture">Profile Picture (JPG/PNG, max 2 MB)</label>
              <input
                id="profile_picture"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setPictureFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>

          <div className="grid-2">
            <FormInput label="Full Name" name="full_name" required value={form.full_name} onChange={handleChange} />
            <FormInput label="Email Address" name="email" value={form.email} disabled />
          </div>

          <div className="grid-3">
            <FormInput label="Phone Number" name="phone_number" value={form.phone_number} onChange={handleChange} placeholder="+91 9876543210" />
            <FormInput label="Current Location" name="current_location" value={form.current_location} onChange={handleChange} placeholder="Bengaluru" />
            <FormInput label="Total Experience (Years)" name="experience_years" type="number" min="0" max="50" value={form.experience_years} onChange={handleChange} />
          </div>

          <FormInput label="Professional Headline" name="headline" value={form.headline} onChange={handleChange} placeholder="e.g. Full Stack Python & React Developer" />
          <FormInput label="Professional Summary" name="summary" as="textarea" rows={4} value={form.summary} onChange={handleChange} placeholder="Summarize your experience, strengths, and career goals..." />

          <FormInput
            label="Technical Skills (comma-separated)"
            name="skillsText"
            value={form.skillsText}
            onChange={handleChange}
            placeholder="Python, Django, React, MySQL, REST API"
            hint="Separate skills with commas."
          />

          <div className="grid-3">
            <FormInput label="LinkedIn URL" name="linkedin_url" type="url" value={form.linkedin_url} onChange={handleChange} placeholder="https://linkedin.com/in/..." />
            <FormInput label="GitHub URL" name="github_url" type="url" value={form.github_url} onChange={handleChange} placeholder="https://github.com/..." />
            <FormInput label="Portfolio URL" name="portfolio_url" type="url" value={form.portfolio_url} onChange={handleChange} placeholder="https://..." />
          </div>

          <div style={{ marginTop: 12, paddingTop: 18, borderTop: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontSize: 15, fontWeight: 600 }}>Education</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addEducation}>
                <Plus size={14} /> Add Education
              </button>
            </div>
            {form.education.map((edu, idx) => (
              <div key={idx} className="grid-3" style={{ gap: 10, alignItems: 'end', marginBottom: 10, padding: 12, background: 'var(--bg-primary)', borderRadius: 6 }}>
                <FormInput label="Degree / Program" name={`edu_deg_${idx}`} value={edu.degree || ''} onChange={(e) => updateEducation(idx, 'degree', e.target.value)} placeholder="B.Tech Computer Science" />
                <FormInput label="Institution" name={`edu_inst_${idx}`} value={edu.institution || ''} onChange={(e) => updateEducation(idx, 'institution', e.target.value)} placeholder="University Name" />
                <div style={{ display: 'flex', gap: 8, alignItems: 'end' }}>
                  <div style={{ flex: 1 }}>
                    <FormInput label="Year" name={`edu_yr_${idx}`} value={edu.year || ''} onChange={(e) => updateEducation(idx, 'year', e.target.value)} placeholder="2024" />
                  </div>
                  <button type="button" className="btn btn-outline-danger btn-sm" style={{ marginBottom: 16 }} onClick={() => removeEducation(idx)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 12, paddingTop: 18, borderTop: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ fontSize: 15, fontWeight: 600 }}>Work Experience</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addExperience}>
                <Plus size={14} /> Add Experience
              </button>
            </div>
            {form.work_experience.map((exp, idx) => (
              <div key={idx} style={{ marginBottom: 12, padding: 12, background: 'var(--bg-primary)', borderRadius: 6 }}>
                <div className="grid-3" style={{ gap: 10 }}>
                  <FormInput label="Job Title" name={`exp_role_${idx}`} value={exp.role || ''} onChange={(e) => updateExperience(idx, 'role', e.target.value)} placeholder="Software Developer" />
                  <FormInput label="Company" name={`exp_comp_${idx}`} value={exp.company || ''} onChange={(e) => updateExperience(idx, 'company', e.target.value)} placeholder="Company Name" />
                  <FormInput label="Duration" name={`exp_dur_${idx}`} value={exp.duration || ''} onChange={(e) => updateExperience(idx, 'duration', e.target.value)} placeholder="2023 - Present" />
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <FormInput label="Summary" name={`exp_desc_${idx}`} value={exp.description || ''} onChange={(e) => updateExperience(idx, 'description', e.target.value)} placeholder="Key responsibilities and accomplishments" />
                  </div>
                  <button type="button" className="btn btn-outline-danger btn-sm" style={{ marginTop: 26 }} onClick={() => removeExperience(idx)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving Profile...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}
    </JobSeekerLayout>
  );
}
