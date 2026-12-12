import React, { useCallback, useEffect, useState } from 'react';
import JobSeekerLayout from '../../layouts/JobSeekerLayout';
import SearchBar from '../../components/SearchBar';
import FilterPanel from '../../components/FilterPanel';
import JobCard from '../../components/JobCard';
import Pagination from '../../components/Pagination';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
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
  sort: 'latest',
};

export default function JobSeekerFindJobsPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [data, setData] = useState({ count: 0, total_pages: 1, current_page: 1, results: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchJobs = useCallback(async (activeFilters, activePage) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: activePage };
      Object.entries(activeFilters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const res = await publicApi.getJobs(params);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs(filters, 1);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
    <JobSeekerLayout>
      <div style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Find Jobs</h1>
        <SearchBar
          searchValue={filters.search}
          locationValue={filters.location}
          onSearchChange={(val) => setFilters((p) => ({ ...p, search: val }))}
          onLocationChange={(val) => setFilters((p) => ({ ...p, location: val }))}
          onSubmit={() => {
            fetchJobs(filters, 1);
          }}
        />
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      <div className="jobs-layout">
        <FilterPanel
          filters={filters}
          onChange={setFilters}
          onApply={() => {
            fetchJobs(filters, 1);
          }}
          onReset={() => {
            setFilters(DEFAULT_FILTERS);
            fetchJobs(DEFAULT_FILTERS, 1);
          }}
        />

        <div>
          {loading ? (
            <LoadingSpinner />
          ) : data.results.length === 0 ? (
            <EmptyState title="No matching jobs found" description="Adjust your search or filters to see more roles." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {data.results.map((job) => (
                <JobCard key={job.id} job={job} showSaveButton onToggleSave={handleToggleSave} />
              ))}
            </div>
          )}

          <Pagination
            currentPage={data.current_page}
            totalPages={data.total_pages}
            totalCount={data.count}
            onPageChange={(nextPage) => {
              fetchJobs(filters, nextPage);
            }}
          />
        </div>
      </div>
    </JobSeekerLayout>
  );
}
