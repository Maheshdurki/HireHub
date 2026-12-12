import React from 'react';

const STATUS_MAP = {
  APPLIED: { label: 'Applied', className: 'badge-navy' },
  UNDER_REVIEW: { label: 'Under Review', className: 'badge-warning' },
  SHORTLISTED: { label: 'Shortlisted', className: 'badge-success' },
  INTERVIEW_SCHEDULED: { label: 'Interview Scheduled', className: 'badge-navy' },
  REJECTED: { label: 'Rejected', className: 'badge-danger' },
  SELECTED: { label: 'Selected', className: 'badge-success' },
  PUBLISHED: { label: 'Published', className: 'badge-success' },
  DRAFT: { label: 'Draft', className: 'badge-neutral' },
  CLOSED: { label: 'Closed', className: 'badge-danger' },
  VERIFIED: { label: 'Verified', className: 'badge-success' },
  PENDING: { label: 'Pending', className: 'badge-warning' },
  APPROVED: { label: 'Approved', className: 'badge-success' },
  SCHEDULED: { label: 'Scheduled', className: 'badge-navy' },
  RESCHEDULED: { label: 'Rescheduled', className: 'badge-warning' },
  COMPLETED: { label: 'Completed', className: 'badge-success' },
  CANCELLED: { label: 'Cancelled', className: 'badge-danger' },
  RESOLVED: { label: 'Resolved', className: 'badge-success' },
  DISMISSED: { label: 'Dismissed', className: 'badge-neutral' },
  REVIEWED: { label: 'Reviewed', className: 'badge-navy' },
  ACTIVE: { label: 'Active', className: 'badge-success' },
  INACTIVE: { label: 'Inactive', className: 'badge-danger' },
};

export default function StatusBadge({ status, label }) {
  const entry = STATUS_MAP[status] || { label: label || status || '—', className: 'badge-neutral' };
  return <span className={`badge ${entry.className}`}>{label || entry.label}</span>;
}
