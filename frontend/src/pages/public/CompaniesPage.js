import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Globe, MapPin } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import Pagination from '../../components/Pagination';
import { publicApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

export default function CompaniesPage() {
  const [search, setSearch] = useState('');
  const [location, setLocation] = useState('');
  const [data, setData] = useState({ count: 0, total_pages: 1, current_page: 1, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCompanies = useCallback(async (activePage = 1, q = search, loc = location) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: activePage };
      if (q.trim()) params.search = q.trim();
      if (loc.trim()) params.location = loc.trim();
      const res = await publicApi.getCompanies(params);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load companies.'));
    } finally {
      setLoading(false);
    }
  }, [search, location]);

  useEffect(() => {
    loadCompanies(1, '', '');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = (e) => {
    e.preventDefault();
    loadCompanies(1, search, location);
  };

  return (
    <PublicLayout>
      <div className="container section-block">
        <div className="section-header">
          <div>
            <h1 className="section-title" style={{ fontSize: 24 }}>Verified Companies</h1>
            <p className="section-subtitle">Explore verified employers actively hiring on HireHub</p>
          </div>
        </div>

        <form className="search-bar-box" style={{ marginTop: 0, marginBottom: 22 }} onSubmit={handleSubmit}>
          <div className="search-input-wrap">
            <input
              type="text"
              placeholder="Search company name or industry..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="search-input-wrap">
            <input
              type="text"
              placeholder="Location..."
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ height: 40 }}>
            Search Companies
          </button>
        </form>

        <ErrorMessage message={error} onDismiss={() => setError('')} />

        {loading ? (
          <LoadingSpinner message="Loading verified companies..." />
        ) : data.results.length === 0 ? (
          <EmptyState
            title="No verified companies found"
            description="Try adjusting your search query or check back as new employers get verified."
          />
        ) : (
          <>
            <div className="grid-3">
              {data.results.map((company) => (
                <div key={company.id} className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {company.logo_url ? (
                      <img
                        src={company.logo_url}
                        alt={company.name}
                        style={{ width: 46, height: 46, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border-color)' }}
                      />
                    ) : (
                      <div style={{ width: 46, height: 46, borderRadius: 6, background: 'var(--navy-subtle)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Building2 size={22} />
                      </div>
                    )}
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 16 }}>{company.name}</div>
                      <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{company.industry}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13, color: 'var(--text-secondary)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <MapPin size={13} /> {company.location}
                    </span>
                    {company.website && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <Globe size={13} />
                        <a href={company.website} target="_blank" rel="noreferrer">{company.website}</a>
                      </span>
                    )}
                  </div>

                  <p style={{ fontSize: 13.5, color: 'var(--text-main)', flex: 1 }}>
                    {company.description?.length > 140
                      ? `${company.description.slice(0, 140)}...`
                      : company.description}
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid var(--border-color)' }}>
                    <span className="badge badge-navy">
                      {company.available_job_count} Available {company.available_job_count === 1 ? 'Job' : 'Jobs'}
                    </span>
                    <Link to={`/jobs?company=${encodeURIComponent(company.name)}`} className="btn btn-secondary btn-sm">
                      View Openings
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              currentPage={data.current_page}
              totalPages={data.total_pages}
              totalCount={data.count}
              onPageChange={(nextPage) => {
                loadCompanies(nextPage, search, location);
              }}
            />
          </>
        )}
      </div>
    </PublicLayout>
  );
}
