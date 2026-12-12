import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import RecruiterLayout from '../../layouts/RecruiterLayout';
import FormInput from '../../components/FormInput';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import { recruiterApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

const EMPLOYMENT_TYPES = [
  { value: 'FULL_TIME', label: 'Full-time' },
  { value: 'PART_TIME', label: 'Part-time' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'REMOTE', label: 'Remote' },
];

const EXPERIENCE_LEVELS = [
  { value: 'ENTRY', label: 'Entry Level (0-2 yrs)' },
  { value: 'MID', label: 'Mid Level (2-5 yrs)' },
  { value: 'SENIOR', label: 'Senior Level (5+ yrs)' },
  { value: 'LEAD', label: 'Lead / Principal' },
];

const STATUS_OPTIONS = [
  { value: 'PUBLISHED', label: 'Published (Live)' },
  { value: 'DRAFT', label: 'Draft (Hidden)' },
  { value: 'CLOSED', label: 'Closed' },
];

export default function PostJobPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    responsibilities: '',
    qualifications: '',
    location: '',
    salary_min: '',
    salary_max: '',
    employment_type: 'FULL_TIME',
    experience_level: 'MID',
    experience_years_min: 1,
    skillsText: '',
    category: 'Software Engineering',
    vacancies: 1,
    application_deadline: '',
    status: 'PUBLISHED',
  });

  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoading(true);
      try {
        const compRes = await recruiterApi.getCompany();
        if (!active) return;
        setCompanyName(compRes.data.company?.name || '');

        if (isEdit) {
          const jobRes = await recruiterApi.getJobDetail(id);
          if (!active) return;
          const j = jobRes.data;
          setForm({
            title: j.title || '',
            description: j.description || '',
            responsibilities: j.responsibilities || '',
            qualifications: j.qualifications || '',
            location: j.location || '',
            salary_min: j.salary_min ?? '',
            salary_max: j.salary_max ?? '',
            employment_type: j.employment_type || 'FULL_TIME',
            experience_level: j.experience_level || 'MID',
            experience_years_min: j.experience_years_min ?? 0,
            skillsText: (j.required_skills || []).join(', '),
            category: j.category || 'Software Engineering',
            vacancies: j.vacancies ?? 1,
            application_deadline: j.application_deadline || '',
            status: j.status || 'PUBLISHED',
          });
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    const payload = {
      title: form.title,
      description: form.description,
      responsibilities: form.responsibilities,
      qualifications: form.qualifications,
      location: form.location,
      salary_min: form.salary_min === '' ? null : Number(form.salary_min),
      salary_max: form.salary_max === '' ? null : Number(form.salary_max),
      employment_type: form.employment_type,
      experience_level: form.experience_level,
      experience_years_min: Number(form.experience_years_min) || 0,
      required_skills: form.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      category: form.category,
      vacancies: Number(form.vacancies) || 1,
      application_deadline: form.application_deadline,
      status: form.status,
    };

    try {
      if (isEdit) {
        await recruiterApi.updateJob(id, payload);
      } else {
        await recruiterApi.createJob(payload);
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save job posting.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <RecruiterLayout>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>{isEdit ? 'Edit Job Posting' : 'Post a New Job'}</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          {companyName ? `Hiring for ${companyName}` : 'Set up your company profile before publishing.'}
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <form onSubmit={handleSubmit} className="panel panel-pad">
          <div className="grid-2">
            <FormInput label="Job Title" name="title" required value={form.title} onChange={handleChange} placeholder="e.g. Python Django Developer" />
            <FormInput label="Company" name="company_display" value={companyName || 'Not Configured'} disabled />
          </div>

          <div className="grid-3">
            <FormInput label="Location" name="location" required value={form.location} onChange={handleChange} placeholder="e.g. Bengaluru or Remote" />
            <FormInput label="Category" name="category" required value={form.category} onChange={handleChange} placeholder="e.g. Software Engineering" />
            <FormInput label="Employment Type" name="employment_type" as="select" value={form.employment_type} onChange={handleChange} options={EMPLOYMENT_TYPES} />
          </div>

          <div className="grid-3">
            <FormInput label="Experience Level" name="experience_level" as="select" value={form.experience_level} onChange={handleChange} options={EXPERIENCE_LEVELS} />
            <FormInput label="Min Years Experience" name="experience_years_min" type="number" min="0" max="30" value={form.experience_years_min} onChange={handleChange} />
            <FormInput label="Number of Vacancies" name="vacancies" type="number" min="1" required value={form.vacancies} onChange={handleChange} />
          </div>

          <div className="grid-3">
            <FormInput label="Minimum Salary (Annual)" name="salary_min" type="number" min="0" value={form.salary_min} onChange={handleChange} placeholder="600000" />
            <FormInput label="Maximum Salary (Annual)" name="salary_max" type="number" min="0" value={form.salary_max} onChange={handleChange} placeholder="1200000" />
            <FormInput label="Application Deadline" name="application_deadline" type="date" required value={form.application_deadline} onChange={handleChange} />
          </div>

          <FormInput
            label="Required Skills (comma-separated)"
            name="skillsText"
            value={form.skillsText}
            onChange={handleChange}
            placeholder="Python, Django, React, MySQL"
          />

          <FormInput label="Job Description" name="description" as="textarea" rows={4} required value={form.description} onChange={handleChange} placeholder="Overview of the role and team..." />
          <FormInput label="Responsibilities" name="responsibilities" as="textarea" rows={4} required value={form.responsibilities} onChange={handleChange} placeholder="Key day-to-day responsibilities..." />
          <FormInput label="Qualifications" name="qualifications" as="textarea" rows={3} required value={form.qualifications} onChange={handleChange} placeholder="Required education, experience, and technical qualifications..." />

          <div className="grid-2" style={{ alignItems: 'end' }}>
            <FormInput label="Posting Status" name="status" as="select" value={form.status} onChange={handleChange} options={STATUS_OPTIONS} />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginBottom: 16 }}>
              <button type="button" className="btn btn-secondary" onClick={() => navigate('/recruiter/jobs')}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : isEdit ? 'Update Job' : 'Publish Job'}
              </button>
            </div>
          </div>
        </form>
      )}
    </RecruiterLayout>
  );
}
