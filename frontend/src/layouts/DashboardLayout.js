import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Menu } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import useAuth from '../hooks/useAuth';
import { notificationsApi } from '../services/hirehubApi';

export default function DashboardLayout({ roleTitle, links, notificationPath, children }) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const fetchUnread = async () => {
      try {
        const res = await notificationsApi.unreadCount();
        if (active) setUnreadCount(res.data.unread_count || 0);
      } catch {
        // Ignore silent polling errors
      }
    };
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-shell">
      <Sidebar
        roleTitle={roleTitle}
        links={links}
        user={user}
        unreadCount={unreadCount}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-main)' }}>
              {roleTitle}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Link to="/jobs" className="btn btn-secondary btn-sm">
              Browse Public Jobs
            </Link>
            {notificationPath && (
              <Link
                to={notificationPath}
                className="btn btn-secondary btn-sm"
                title="Notifications"
                style={{ position: 'relative' }}
              >
                <Bell size={15} />
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="badge badge-navy" style={{ padding: '0 6px', fontSize: 11 }}>
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}
          </div>
        </header>

        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
