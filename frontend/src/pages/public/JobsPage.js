import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PublicLayout from '../../layouts/PublicLayout';
import SearchBar from '../../components/SearchBar';
import FilterPanel from '../../components/FilterPanel';
import JobCard from '../../components/JobCard';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import useAuth from '../../hooks/useAuth';
import { jobSeekerApi, publicApi } from '../../services/hirehubApi';
import { getErrorMessage } from '../../utils/formatters';

const DEFAULT_FILTERS = {
  search: '',
  location: '',
  company: '',
  employment_type: '',
  experience_level: '',
  salary_min: '',
  salary_max: '',
  category: '',
  sort: 'latest',
};

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    search: searchParams.get('search') || '',
    location: searchParams.get('location') || '',
    company: searchParams.get('company') || '',
    employment_type: searchParams.get('employment_type') || '',
    experience_level: searchParams.get('experience_level') || '',
    salary_min: searchParams.get('salary_min') || '',
    salary_max: searchParams.get('salary_max') || '',
    category: searchParams.get('category') || '',
    sort: searchParams.get('sort') || 'latest',
  }));
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [data, setData] = useState({ count: 0, total_pages: 1, current_page: 1, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchJobs = useCallback(async (activeFilters, activePage) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: activePage };
      Object.entries(activeFilters).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) {
          params[k] = v;
        }
      });
      const res = await publicApi.getJobs(params);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load job listings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs(filters, page);
  }, [fetchJobs, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyFilters = (nextFilters = filters, nextPage = 1) => {
    const params = {};
    Object.entries(nextFilters).forEach(([k, v]) => {
      if (v) params[k] = v;
    });
    if (nextPage > 1) params.page = String(nextPage);
    setSearchParams(params);
    setPage(nextPage);
    fetchJobs(nextFilters, nextPage);
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    applyFilters(DEFAULT_FILTERS, 1);
  };

  const handleToggleSave = async (job) => {
    try {
      await jobSeekerApi.saveJob(job.id, true);
      setData((prev) => ({
        ...prev,
        results: prev.results.map((item) =>
          item.id === job.id ? { ...item, is_saved: !item.is_saved } : item
        ),
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <PublicLayout>
      <div className="container section-block">
        <div style={{ marginBottom: 20 }}>
          <h1 className="section-title" style={{ fontSize: 24 }}>Find Jobs</h1>
          <p className="section-subtitle">
            Browse verified openings across engineering, product, operations, and more.
          </p>
          <SearchBar
            searchValue={filters.search}
            locationValue={filters.location}
            onSearchChange={(val) => setFilters((prev) => ({ ...prev, search: val }))}
            onLocationChange={(val) => setFilters((prev) => ({ ...prev, location: val }))}
            onSubmit={() => applyFilters(filters, 1)}
          />
        </div>

        <ErrorMessage message={error} onDismiss={() => setError('')} />

        <div className="jobs-layout">
          <FilterPanel
            filters={filters}
            onChange={setFilters}
            onApply={() => applyFilters(filters, 1)}
            onReset={handleReset}
          />

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                Showing {data.results.length} of {data.count} matching {data.count === 1 ? 'job' : 'jobs'}
              </span>
            </div>

            {loading ? (
              <LoadingSpinner message="Searching jobs..." />
            ) : data.results.length === 0 ? (
              <EmptyState
                title="No jobs match your filters"
                description="Try clearing some filters or searching with broader keywords."
                action={
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
                    Clear All Filters
                  </button>
                }
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {data.results.map((job) => (
                  <JobCard
                    key={job.id}
                    job={job}
                    showSaveButton={user?.role === 'JOB_SEEKER'}
                    onToggleSave={handleToggleSave}
                  />
                ))}
              </div>
            )}

            <Pagination
              currentPage={data.current_page}
              totalPages={data.total_pages}
              totalCount={data.count}
              onPageChange={(nextPage) => applyFilters(filters, nextPage)}
            />
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
