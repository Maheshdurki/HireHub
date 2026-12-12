import React from 'react';
import {
  Bell,
  Briefcase,
  Building2,
  Calendar,
  LayoutDashboard,
  PlusCircle,
  Users,
} from 'lucide-react';
import DashboardLayout from './DashboardLayout';

const RECRUITER_LINKS = [
  { to: '/recruiter/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/recruiter/company', label: 'Company Profile', icon: Building2 },
  { to: '/recruiter/post-job', label: 'Post a Job', icon: PlusCircle },
  { to: '/recruiter/jobs', label: 'Manage Jobs', icon: Briefcase },
  { to: '/recruiter/applicants', label: 'Manage Applicants', icon: Users },
  { to: '/recruiter/interviews', label: 'Interviews', icon: Calendar },
  { to: '/recruiter/notifications', label: 'Notifications', icon: Bell, badgeKey: 'notifications' },
];

export default function RecruiterLayout({ children }) {
  return (
    <DashboardLayout
      roleTitle="Recruiter Workspace"
      links={RECRUITER_LINKS}
      notificationPath="/recruiter/notifications"
    >
      {children}
    </DashboardLayout>
  );
}
