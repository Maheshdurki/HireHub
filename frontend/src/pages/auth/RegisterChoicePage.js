import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Building2 } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';

export default function RegisterChoicePage() {
  return (
    <PublicLayout>
      <div className="auth-wrapper">
        <div className="auth-card" style={{ maxWidth: 640 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Create a HireHub Account</h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 22 }}>
            Choose how you plan to use HireHub.
          </p>

          <div className="grid-2">
            <div className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Briefcase size={24} color="#244A73" />
              <h2 style={{ fontSize: 17, fontWeight: 600 }}>Job Seeker</h2>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', flex: 1 }}>
                Build your profile, upload your PDF resume, apply to jobs, and track interviews.
              </p>
              <Link to="/register/job-seeker" className="btn btn-primary">
                Register as Job Seeker
              </Link>
            </div>

            <div className="panel panel-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Building2 size={24} color="#244A73" />
              <h2 style={{ fontSize: 17, fontWeight: 600 }}>Recruiter / Employer</h2>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', flex: 1 }}>
                Create your company profile, post open positions, review resumes, and schedule interviews.
              </p>
              <Link to="/register/recruiter" className="btn btn-secondary">
                Register as Recruiter
              </Link>
            </div>
          </div>

          <div style={{ marginTop: 20, textAlign: 'center', fontSize: 13.5, color: 'var(--text-secondary)' }}>
            Already have an account? <Link to="/login">Login</Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
