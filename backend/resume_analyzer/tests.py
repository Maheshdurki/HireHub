from datetime import timedelta

from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from companies.models import Company
from job_seekers.models import JobSeekerProfile
from jobs.models import Job, Skill
from recruiters.models import RecruiterProfile


def build_text_pdf(text):
    """Build a minimal valid single-page PDF containing extractable ASCII text."""
    safe_text = text.replace('\\', '\\\\').replace('(', '\\(').replace(')', '\\)')
    stream_content = f'BT /F1 12 Tf 50 750 Td ({safe_text}) Tj ET'.encode('latin-1')
    objects = [
        b'1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
        b'2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
        b'3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
        f'4 0 obj\n<< /Length {len(stream_content)} >>\nstream\n'.encode('latin-1') + stream_content + b'\nendstream\nendobj\n',
        b'5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    ]
    pdf = bytearray(b'%PDF-1.4\n')
    offsets = []
    for obj in objects:
        offsets.append(len(pdf))
        pdf.extend(obj)
    xref_pos = len(pdf)
    pdf.extend(f'xref\n0 {len(objects) + 1}\n0000000000 65535 f \n'.encode('latin-1'))
    for offset in offsets:
        pdf.extend(f'{offset:010d} 00000 n \n'.encode('latin-1'))
    pdf.extend(
        f'trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n'.encode('latin-1')
    )
    return bytes(pdf)


class ResumeAnalyzerTests(APITestCase):
    """Tests for deterministic PDF extraction, skill matching, score calculation, and invalid PDF rejection."""

    def setUp(self):
        self.seeker = User.objects.create_user(
            email='analyzer_seeker@example.com',
            full_name='Priya Iyer',
            password='Password!123',
            role=User.Role.JOB_SEEKER,
        )
        self.seeker_profile = JobSeekerProfile.objects.create(user=self.seeker)

        recruiter_user = User.objects.create_user(
            email='analyzer_recruiter@example.com',
            full_name='Recruiter',
            password='Password!123',
            role=User.Role.RECRUITER,
        )
        company = Company.objects.create(
            name='DataScale Systems',
            industry='Software',
            location='Bengaluru',
            description='Web apps',
            contact_email='hr@datascale.example',
        )
        recruiter_profile = RecruiterProfile.objects.create(user=recruiter_user, company=company)
        self.job = Job.objects.create(
            recruiter=recruiter_profile,
            company=company,
            title='Full Stack Engineer',
            description='Build backend and frontend services.',
            responsibilities='Develop APIs and UI.',
            qualifications='Python, Django, React, MySQL',
            location='Bengaluru',
            application_deadline=timezone.localdate() + timedelta(days=10),
        )
        for name in ['Python', 'Django', 'React', 'MySQL']:
            self.job.required_skills.add(Skill.objects.create(name=name))

    def _auth(self):
        res = self.client.post(
            reverse('login'),
            {'email': 'analyzer_seeker@example.com', 'password': 'Password!123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_analyze_resume_transparent_skill_matching(self):
        self._auth()

        pdf_bytes = build_text_pdf(
            'Priya Iyer - Skills: Python React HTML CSS - Education: B.Tech Computer Science - Software Developer Experience 2 years'
        )
        resume_file = SimpleUploadedFile('priya_cv.pdf', pdf_bytes, content_type='application/pdf')
        res = self.client.post(
            reverse('resume-analyze'),
            {'job_id': self.job.id, 'file': resume_file},
            format='multipart',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        analysis = res.data['analysis']
        self.assertEqual(set(analysis['matching_skills']), {'Python', 'React'})
        self.assertEqual(set(analysis['missing_skills']), {'Django', 'MySQL'})
        self.assertEqual(analysis['match_score'], 50.0)
        self.assertIn('does not predict hiring outcomes', res.data['disclaimer'])

        # History saved in DB
        hist = self.client.get(reverse('resume-analysis-history'))
        self.assertEqual(hist.status_code, status.HTTP_200_OK)
        self.assertEqual(hist.data['count'], 1)

    def test_reject_invalid_pdf_file(self):
        self._auth()
        bad_file = SimpleUploadedFile('broken.pdf', b'%PDF-1.4 corrupted garbage bytes', content_type='application/pdf')
        res = self.client.post(
            reverse('resume-analyze'),
            {'job_id': self.job.id, 'file': bad_file},
            format='multipart',
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
