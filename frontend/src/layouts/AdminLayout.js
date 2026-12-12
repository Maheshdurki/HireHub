import React from 'react';
import {
  BarChart3,
  Briefcase,
  Building2,
  ClipboardList,
  Flag,
  LayoutDashboard,
  Megaphone,
  UserCheck,
  Users,
} from 'lucide-react';
import DashboardLayout from './DashboardLayout';

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/recruiters', label: 'Recruiters', icon: UserCheck },
  { to: '/admin/companies', label: 'Companies', icon: Building2 },
  { to: '/admin/jobs', label: 'Job Postings', icon: Briefcase },
  { to: '/admin/applications', label: 'Applications', icon: ClipboardList },
  { to: '/admin/reports', label: 'Reported Content', icon: Flag },
  { to: '/admin/analytics', label: 'Platform Analytics', icon: BarChart3 },
  { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
];

export default function AdminLayout({ children }) {
  return (
    <DashboardLayout roleTitle="Administrator Console" links={ADMIN_LINKS}>
      {children}
    </DashboardLayout>
  );
}
