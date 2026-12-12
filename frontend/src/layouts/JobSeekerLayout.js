import React from 'react';
import {
  Bell,
  Bookmark,
  Briefcase,
  Calendar,
  FileSearch,
  FileText,
  LayoutDashboard,
  Search,
  User,
} from 'lucide-react';
import DashboardLayout from './DashboardLayout';

const JOB_SEEKER_LINKS = [
  { to: '/job-seeker/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/job-seeker/profile', label: 'My Profile', icon: User },
  { to: '/job-seeker/resume', label: 'Resume Management', icon: FileText },
  { to: '/job-seeker/find-jobs', label: 'Find Jobs', icon: Search },
  { to: '/job-seeker/applications', label: 'My Applications', icon: Briefcase },
  { to: '/job-seeker/saved-jobs', label: 'Saved Jobs', icon: Bookmark },
  { to: '/job-seeker/interviews', label: 'My Interviews', icon: Calendar },
  { to: '/job-seeker/resume-analyzer', label: 'Resume Analyzer', icon: FileSearch },
  { to: '/job-seeker/notifications', label: 'Notifications', icon: Bell, badgeKey: 'notifications' },
];

export default function JobSeekerLayout({ children }) {
  return (
    <DashboardLayout
      roleTitle="Job Seeker Workspace"
      links={JOB_SEEKER_LINKS}
      notificationPath="/job-seeker/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
