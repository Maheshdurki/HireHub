import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';

export default function Sidebar({
  roleTitle,
  links,
  user,
  unreadCount = 0,
  isOpen,
  onClose,
  onLogout,
}) {
  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <Link to="/" className="brand-logo" onClick={onClose}>
          <span className="brand-mark">H</span>
          <span>HireHub</span>
        </Link>
        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Close sidebar"
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </div>

      <div style={{ padding: '12px 16px 4px', fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {roleTitle}
      </div>

      <nav className="sidebar-nav">
        {links.map((item) => {
          const Icon = item.icon;
          const showBadge = item.badgeKey === 'notifications' && unreadCount > 0;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              {Icon && <Icon size={17} />}
              <span style={{ flex: 1 }}>{item.label}</span>
              {showBadge && (
                <span className="badge badge-navy" style={{ fontSize: 11, padding: '1px 7px' }}>
                  {unreadCount}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-main)' }}>
            {user?.full_name}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {user?.email}
          </div>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={onLogout}>
          <LogOut size={14} />
          Logout
        </button>
      </div>
    </aside>
  );
}
