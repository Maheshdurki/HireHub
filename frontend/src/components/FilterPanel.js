import React from 'react';
import FormInput from './FormInput';

const EMPLOYMENT_OPTIONS = [
  { value: '', label: 'All Types' },
  { value: 'FULL_TIME', label: 'Full-time' },
  { value: 'PART_TIME', label: 'Part-time' },
  { value: 'INTERNSHIP', label: 'Internship' },
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'REMOTE', label: 'Remote' },
];

const EXPERIENCE_OPTIONS = [
  { value: '', label: 'All Levels' },
  { value: 'ENTRY', label: 'Entry Level (0-2 yrs)' },
  { value: 'MID', label: 'Mid Level (2-5 yrs)' },
  { value: 'SENIOR', label: 'Senior Level (5+ yrs)' },
  { value: 'LEAD', label: 'Lead / Principal' },
];

const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest Postings' },
  { value: 'oldest', label: 'Oldest Postings' },
  { value: 'salary_high', label: 'Highest Salary' },
  { value: 'salary_low', label: 'Lowest Salary' },
];

export default function FilterPanel({ filters, onChange, onApply, onReset }) {
  const handleField = (e) => {
    onChange({ ...filters, [e.target.name]: e.target.value });
  };

  return (
    <aside className="panel panel-pad">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600 }}>Filters</h3>
        <button
          type="button"
          onClick={onReset}
          style={{ background: 'none', border: 'none', color: 'var(--navy)', fontSize: 13, cursor: 'pointer', fontWeight: 500 }}
        >
          Reset
        </button>
      </div>

      <FormInput
        label="Company"
        name="company"
        value={filters.company}
        onChange={handleField}
        placeholder="e.g. Acme Systems"
      />

      <FormInput
        label="Employment Type"
        name="employment_type"
        as="select"
        value={filters.employment_type}
        onChange={handleField}
        options={EMPLOYMENT_OPTIONS}
      />

      <FormInput
        label="Experience Level"
        name="experience_level"
        as="select"
        value={filters.experience_level}
        onChange={handleField}
        options={EXPERIENCE_OPTIONS}
      />

      <div className="grid-2" style={{ gap: 10 }}>
        <FormInput
          label="Min Salary"
          name="salary_min"
          type="number"
          value={filters.salary_min}
          onChange={handleField}
          placeholder="300000"
        />
        <FormInput
          label="Max Salary"
          name="salary_max"
          type="number"
          value={filters.salary_max}
          onChange={handleField}
          placeholder="2000000"
        />
      </div>

      <FormInput
        label="Sort By"
        name="sort"
        as="select"
        value={filters.sort}
        onChange={handleField}
        options={SORT_OPTIONS}
      />

      <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={onApply}>
        Apply Filters
      </button>
    </aside>
  );
}
