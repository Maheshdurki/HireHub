import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, MapPin } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SearchBar from '../../components/SearchBar';
import JobCard from '../../components/JobCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import EmptyState from '../../components/EmptyState';
import useAuth from '../../hooks/useAuth';
import { jobSeekerApi, publicApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  const loadSummary = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await publicApi.getHomeSummary();
      setSummary(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load platform overview.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const handleHeroSearch = () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/jobs?${params.toString()}`);
  };

  const handleToggleSave = async (job) => {
    try {
      await jobSeekerApi.saveJob(job.id, true);
      setSummary((prev) => ({
        ...prev,
        recent_jobs: prev.recent_jobs.map((item) =>
          item.id === job.id ? { ...item, is_saved: !item.is_saved } : item
        ),
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <PublicLayout>
      <section className="hero-section">
        <div className="container hero-content">
          <h1 className="hero-title">Find the Right Job. Build Your Future.</h1>
          <p className="hero-desc">
            Discover opportunities from companies, explore careers and take the next step in your professional journey.
          </p>
          <SearchBar
            searchValue={search}
            locationValue={location}
            onSearchChange={setSearch}
            onLocationChange={setLocation}
            onSubmit={handleHeroSearch}
          />
        </div>
      </section>

      <div className="container section-block">
        <ErrorMessage message={error} onDismiss={() => setError('')} />

        {loading ? (
          <LoadingSpinner message="Loading live opportunities..." />
        ) : (
          summary && (
            <>
              <div className="metrics-row" style={{ marginBottom: 36 }}>
                <div className="metric-box">
                  <div className="metric-label">Active Job Postings</div>
                  <div className="metric-value">{summary.stats.active_jobs}</div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">Verified Companies</div>
                  <div className="metric-value">{summary.stats.verified_companies}</div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">Registered Job Seekers</div>
                  <div className="metric-value">{summary.stats.registered_job_seekers}</div>
                </div>
                <div className="metric-box">
                  <div className="metric-label">Applications Submitted</div>
                  <div className="metric-value">{summary.stats.total_applications}</div>
                </div>
              </div>

              <section style={{ marginBottom: 40 }}>
                <div className="section-header">
                  <div>
                    <h2 className="section-title">Recently Posted Jobs</h2>
                    <p className="section-subtitle">Latest open positions published by employers</p>
                  </div>
                  <Link to="/jobs" className="btn btn-secondary btn-sm">
                    View All Jobs
                  </Link>
                </div>

                {summary.recent_jobs.length === 0 ? (
                  <EmptyState
                    title="No open jobs published yet"
                    description="Check back soon or register as a recruiter to post your first vacancy."
                  />
                ) : (
                  <div className="grid-2">
                    {summary.recent_jobs.map((job) => (
                      <JobCard
                        key={job.id}
                        job={job}
                        showSaveButton={user?.role === 'JOB_SEEKER'}
                        onToggleSave={handleToggleSave}
                      />
                    ))}
                  </div>
                )}
              </section>

              {summary.popular_categories.length > 0 && (
                <section style={{ marginBottom: 40 }}>
                  <div className="section-header">
                    <div>
                      <h2 className="section-title">Popular Job Categories</h2>
                      <p className="section-subtitle">Explore open roles grouped by domain</p>
                    </div>
                  </div>
                  <div className="grid-4">
                    {summary.popular_categories.map((cat) => (
                      <Link
                        key={cat.category}
                        to={`/jobs?category=${encodeURIComponent(cat.category)}`}
                        className="panel panel-pad"
                        style={{ display: 'block', textDecoration: 'none' }}
                      >
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{cat.category}</div>
                        <div style={{ marginTop: 4, fontSize: 13, color: 'var(--text-secondary)' }}>
                          {cat.job_count} open {cat.job_count === 1 ? 'position' : 'positions'}
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              <section>
                <div className="section-header">
                  <div>
                    <h2 className="section-title">Featured Verified Companies</h2>
                    <p className="section-subtitle">Organizations verified by HireHub administrators</p>
                  </div>
                  <Link to="/companies" className="btn btn-secondary btn-sm">
                    Browse Companies
                  </Link>
                </div>

                {summary.featured_companies.length === 0 ? (
                  <EmptyState
                    title="No verified companies yet"
                    description="Verified employers will appear here once approved."
                  />
                ) : (
                  <div className="grid-3">
                    {summary.featured_companies.map((company) => (
                      <div key={company.id} className="panel panel-pad">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                          {company.logo_url ? (
                            <img
                              src={company.logo_url}
                              alt={company.name}
                              style={{ width: 42, height: 42, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border-color)' }}
                            />
                          ) : (
                            <div style={{ width: 42, height: 42, borderRadius: 6, background: 'var(--navy-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--navy)' }}>
                              <Building2 size={20} />
                            </div>
                          )}
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{company.name}</div>
                            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{company.industry}</div>
                          </div>
                        </div>
                        <div style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 10 }}>
                          <MapPin size={13} />
                          <span>{company.location}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span className="badge badge-navy">
                            {company.available_job_count} Open Jobs
                          </span>
                          <Link to={`/jobs?company=${encodeURIComponent(company.name)}`} style={{ fontSize: 13, fontWeight: 500 }}>
                            View Roles →
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )
        )}
      </div>
    </PublicLayout>
  );
}
