import React from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Briefcase, Calendar, MapPin } from 'lucide-react';
import { formatDate, formatSalaryRange } from '../utils/formatters';
import StatusBadge from './StatusBadge';

export default function JobCard({ job, onToggleSave, showSaveButton = false }) {
  return (
    <div className="job-card">
      <div className="job-card-top">
        <div>
          <Link to={`/jobs/${job.id}`} className="job-title" style={{ display: 'inline-block' }}>
            {job.title}
          </Link>
          <div className="job-company">
            {job.company_name}
            {job.company_verified && (
              <span className="badge badge-success" style={{ marginLeft: 8, fontSize: 11 }}>
                Verified
              </span>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {job.has_applied && <StatusBadge status={job.application_status || 'APPLIED'} />}
          {showSaveButton && onToggleSave && (
            <button
              type="button"
              className={`btn btn-sm ${job.is_saved ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => onToggleSave(job)}
              title={job.is_saved ? 'Remove from saved jobs' : 'Save job'}
            >
              <Bookmark size={14} />
              {job.is_saved ? 'Saved' : 'Save'}
            </button>
          )}
        </div>
      </div>

      <div className="job-meta-list">
        <span className="job-meta-item">
          <MapPin size={14} />
          {job.location}
        </span>
        <span className="job-meta-item">
          <Briefcase size={14} />
          {job.employment_type_display || job.employment_type} · {job.experience_level_display || job.experience_level}
        </span>
        <span className="job-meta-item">
          {formatSalaryRange(job.salary_min, job.salary_max)}
        </span>
        <span className="job-meta-item">
          <Calendar size={14} />
          Posted {formatDate(job.created_at)}
        </span>
      </div>

      {job.required_skills?.length > 0 && (
        <div className="skill-tags">
          {job.required_skills.slice(0, 6).map((skill) => (
            <span key={skill} className="skill-tag">
              {skill}
            </span>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
        <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
          Deadline: {formatDate(job.application_deadline)}
        </span>
        <Link to={`/jobs/${job.id}`} className="btn btn-primary btn-sm">
          View Details
        </Link>
      </div>
    </div>
  );
}
