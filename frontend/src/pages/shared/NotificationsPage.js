import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import JobSeekerLayout from '../../layouts/JobSeekerLayout';
import RecruiterLayout from '../../layouts/RecruiterLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import ErrorMessage from '../../components/ErrorMessage';
import useAuth from '../../hooks/useAuth';
import { notificationsApi } from '../../services/hirehubApi';
import { formatDate, getErrorMessage } from '../../utils/formatters';

export default function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationsApi.list({ page_size: 30 });
      setItems(res.data.results || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await notificationsApi.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const Layout = user?.role === 'RECRUITER' ? RecruiterLayout : JobSeekerLayout;

  return (
    <Layout>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Notifications</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
            Updates on applications, shortlisting, interviews, and announcements.
          </p>
        </div>

        {items.some((n) => !n.is_read) && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleMarkAllRead}>
            Mark All as Read
          </button>
        )}
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner />
      ) : items.length === 0 ? (
        <EmptyState title="No notifications yet" description="Important recruitment updates will appear here." />
      ) : (
        <div className="panel">
          {items.map((notif, idx) => (
            <div
              key={notif.id}
              style={{
                padding: '16px 20px',
                borderBottom: idx < items.length - 1 ? '1px solid var(--border-color)' : 'none',
                background: notif.is_read ? 'var(--surface-white)' : '#F4F7FB',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: 14.5 }}>{notif.title}</span>
                  {!notif.is_read && <span className="badge badge-navy">New</span>}
                  <span className="badge badge-neutral">{notif.type_display}</span>
                </div>
                <p style={{ marginTop: 6, color: 'var(--text-main)', fontSize: 14 }}>{notif.message}</p>
                <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                  {formatDate(notif.created_at)}
                  {notif.related_url && (
                    <>
                      {' · '}
                      <Link to={notif.related_url}>Open</Link>
                    </>
                  )}
                </div>
              </div>

              {!notif.is_read && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleMarkRead(notif.id)}
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
