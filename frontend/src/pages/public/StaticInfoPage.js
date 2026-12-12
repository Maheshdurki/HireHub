import React from 'react';
import PublicLayout from '../../layouts/PublicLayout';

const CONTENT = {
  about: {
    title: 'About HireHub',
    paragraphs: [
      'HireHub is an online job recruitment and application management platform designed to connect qualified job seekers with verified employers across industries.',
      'Job seekers can build detailed professional profiles, upload PDF resumes securely, filter opportunities by location, salary, and experience, track application statuses, and analyze resume-to-job skill alignment.',
      'Recruiters manage company profiles, publish vacancies, review candidate resumes, shortlist applicants, and schedule interviews from a unified workspace.',
    ],
  },
  contact: {
    title: 'Contact HireHub Support',
    paragraphs: [
      'For platform support, recruiter verification inquiries, or account assistance, reach out to our team at support@hirehub.local.',
      'Recruiters requesting expedited company verification should ensure their official company website and contact email are included in their Company Profile.',
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    paragraphs: [
      'HireHub protects candidate personal information and uploaded PDF resumes. Resume files are stored in restricted private storage and are accessible only to the owning job seeker and recruiters reviewing applications submitted to their own job postings.',
      'We do not sell personal profile data to third parties or expose private credentials.',
    ],
  },
  terms: {
    title: 'Terms of Service',
    paragraphs: [
      'Employers and recruiters must publish accurate, lawful job descriptions and compensation information. Suspicious or misleading postings can be reported by users and removed by platform administrators.',
      'Job seekers must submit authentic profile information and resumes. Automated or abusive scraping of candidate or employer data is prohibited.',
    ],
  },
};

export default function StaticInfoPage({ pageKey }) {
  const page = CONTENT[pageKey] || CONTENT.about;
  return (
    <PublicLayout>
      <div className="container section-block" style={{ maxWidth: 820 }}>
        <div className="panel panel-pad">
          <h1 style={{ fontSize: 24, fontWeight: 700, marginBottom: 16 }}>{page.title}</h1>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, color: 'var(--text-main)', lineHeight: 1.7 }}>
            {page.paragraphs.map((text, idx) => (
              <p key={idx}>{text}</p>
            ))}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
