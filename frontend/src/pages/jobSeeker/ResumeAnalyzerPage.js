import React, { useEffect, useState } from 'react';
import JobSeekerLayout from '../../layouts/JobSeekerLayout';
import FormInput from '../../components/FormInput';
import ErrorMessage from '../../components/ErrorMessage';
import LoadingSpinner from '../../components/LoadingSpinner';
import { jobSeekerApi, publicApi, resumeAnalyzerApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function ResumeAnalyzerPage() {
  const [jobs, setJobs] = useState([]);
  const [hasProfileResume, setHasProfileResume] = useState(false);
  const [history, setHistory] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [mode, setMode] = useState('job'); // 'job' | 'custom'
  const [selectedJobId, setSelectedJobId] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [useExistingResume, setUseExistingResume] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    let active = true;
    const init = async () => {
      setLoadingInit(true);
      try {
        const [jobsRes, resumeRes, histRes] = await Promise.all([
          publicApi.getJobs({ page_size: 50 }),
          jobSeekerApi.getResume(),
          resumeAnalyzerApi.history(),
        ]);
        if (!active) return;
        const jobList = jobsRes.data.results || [];
        setJobs(jobList);
        if (jobList.length > 0) setSelectedJobId(String(jobList[0].id));
        const hasRes = Boolean(resumeRes.data.resume);
        setHasProfileResume(hasRes);
        setUseExistingResume(hasRes);
        setHistory(histRes.data.results || []);
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setLoadingInit(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'job' && !selectedJobId) {
      setError('Please select a target job posting.');
      return;
    }
    if (mode === 'custom' && !customDescription.trim()) {
      setError('Please paste a job description to compare against.');
      return;
    }
    if (!useExistingResume && !pdfFile) {
      setError('Please select a PDF resume file or choose your uploaded profile resume.');
      return;
    }

    setAnalyzing(true);
    try {
      const fd = new FormData();
      if (mode === 'job') {
        fd.append('job_id', selectedJobId);
      } else {
        fd.append('job_description', customDescription);
      }
      if (useExistingResume) {
        fd.append('use_existing_resume', 'true');
      } else if (pdfFile) {
        fd.append('file', pdfFile);
      }

      const res = await resumeAnalyzerApi.analyze(fd);
      setResult(res.data);
      setHistory((prev) => [res.data.analysis, ...prev]);
    } catch (err) {
      setError(getErrorMessage(err, 'Resume analysis failed.'));
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <JobSeekerLayout>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Resume Analyzer</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Compare your PDF resume against a job description to see matching skills, missing skills, and improvement suggestions.
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loadingInit ? (
        <LoadingSpinner />
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <form onSubmit={handleAnalyze} className="panel panel-pad">
            <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>Run Skill Match Analysis</h2>

            <div className="form-group">
              <label className="form-label">Target Role Source</label>
              <div style={{ display: 'flex', gap: 16 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                  <input type="radio" checked={mode === 'job'} onChange={() => setMode('job')} />
                  Select Existing Job
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                  <input type="radio" checked={mode === 'custom'} onChange={() => setMode('custom')} />
                  Paste Job Description
                </label>
              </div>
            </div>

            {mode === 'job' ? (
              <FormInput
                label="Select Job Posting"
                name="selectedJobId"
                as="select"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                options={
                  jobs.length > 0
                    ? jobs.map((j) => ({ value: String(j.id), label: `${j.title} — ${j.company_name}` }))
                    : [{ value: '', label: 'No active jobs available' }]
                }
              />
            ) : (
              <FormInput
                label="Job Requirements / Description"
                name="customDescription"
                as="textarea"
                rows={5}
                value={customDescription}
                onChange={(e) => setCustomDescription(e.target.value)}
                placeholder="Paste required skills and job qualifications (e.g. Python, Django, React, MySQL)..."
              />
            )}

            <div className="form-group">
              <label className="form-label">Resume Source</label>
              {hasProfileResume && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, fontSize: 14 }}>
                  <input
                    type="checkbox"
                    checked={useExistingResume}
                    onChange={(e) => setUseExistingResume(e.target.checked)}
                  />
                  Use my uploaded profile resume
                </label>
              )}

              {!useExistingResume && (
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="form-control"
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                />
              )}
            </div>

            <button type="submit" className="btn btn-primary" disabled={analyzing}>
              {analyzing ? 'Analyzing Resume...' : 'Analyze Resume'}
            </button>
          </form>

          <div className="panel panel-pad">
            <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>Analysis Results</h2>
            {!result ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                Select a job and upload or choose your PDF resume to view transparent skill-matching results.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontWeight: 600 }}>Skill-Match Score</span>
                    <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--navy)' }}>
                      {result.analysis.match_score}%
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${Math.min(result.analysis.match_score, 100)}%` }} />
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 6 }}>
                    {result.criteria_summary}
                  </div>
                </div>

                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 6 }}>Matching Skills</div>
                  {result.analysis.matching_skills.length === 0 ? (
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>None detected</span>
                  ) : (
                    <div className="skill-tags">
                      {result.analysis.matching_skills.map((s) => (
                        <span key={s} className="badge badge-success">{s}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 6 }}>Missing Skills</div>
                  {result.analysis.missing_skills.length === 0 ? (
                    <span style={{ fontSize: 13, color: 'var(--success)' }}>No missing skills detected</span>
                  ) : (
                    <div className="skill-tags">
                      {result.analysis.missing_skills.map((s) => (
                        <span key={s} className="badge badge-danger">{s}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 6 }}>All Skills Extracted from Resume</div>
                  <div className="skill-tags">
                    {result.analysis.extracted_skills.map((s) => (
                      <span key={s} className="skill-tag">{s}</span>
                    ))}
                  </div>
                </div>

                {result.analysis.extracted_education?.length > 0 && (
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 4 }}>Detected Education</div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)' }}>
                      {result.analysis.extracted_education.map((line, i) => <li key={i}>{line}</li>)}
                    </ul>
                  </div>
                )}

                {result.analysis.extracted_experience?.length > 0 && (
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 4 }}>Detected Experience</div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: 'var(--text-secondary)' }}>
                      {result.analysis.extracted_experience.map((line, i) => <li key={i}>{line}</li>)}
                    </ul>
                  </div>
                )}

                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 6 }}>Improvement Suggestions</div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: 'var(--text-main)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {result.analysis.suggestions.map((tip, i) => <li key={i}>{tip}</li>)}
                  </ul>
                </div>

                <div className="alert alert-info" style={{ marginBottom: 0, fontSize: 12.5 }}>
                  {result.disclaimer}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="panel panel-pad" style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>Recent Analysis History</h2>
          <div className="table-wrap">
            <table className="hh-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Resume</th>
                  <th>Target Role</th>
                  <th>Score</th>
                  <th>Matching</th>
                  <th>Missing</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 8).map((item) => (
                  <tr key={item.id}>
                    <td>{formatDate(item.created_at)}</td>
                    <td>{item.resume_filename}</td>
                    <td>{item.job_title ? `${item.job_title} (${item.company_name})` : 'Custom Job Description'}</td>
                    <td><strong>{item.match_score}%</strong></td>
                    <td>{item.matching_skills.join(', ') || '—'}</td>
                    <td>{item.missing_skills.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </JobSeekerLayout>
  );
}
