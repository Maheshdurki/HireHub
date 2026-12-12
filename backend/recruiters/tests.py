import shutil
import tempfile
from datetime import date, timedelta
from io import BytesIO

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from pypdf import PdfWriter
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from applications.models import JobApplication
from job_seekers.models import JobSeekerProfile, Resume
from notifications.models import Notification
from recruiters.models import RecruiterProfile


def _valid_pdf():
    writer = PdfWriter()
    writer.add_blank_page(width=612, height=792)
    buf = BytesIO()
    writer.write(buf)
    return buf.getvalue()


class RecruiterWorkflowTests(APITestCase):
    """Tests for recruiter company management, job CRUD, applicant review, ownership checks, and interviews."""

    def setUp(self):
        self.temp_dir = tempfile.mkdtemp()

        self.recruiter_a = User.objects.create_user(
            email='recruiter_a@example.com',
            full_name='Recruiter A',
            password='Password!123',
            role=User.Role.RECRUITER,
        )
        RecruiterProfile.objects.create(user=self.recruiter_a)

        self.recruiter_b = User.objects.create_user(
            email='recruiter_b@example.com',
            full_name='Recruiter B',
            password='Password!123',
            role=User.Role.RECRUITER,
        )
        RecruiterProfile.objects.create(user=self.recruiter_b)

        self.seeker = User.objects.create_user(
            email='applicant@example.com',
            full_name='Kiran Patel',
            password='Password!123',
            role=User.Role.JOB_SEEKER,
        )
        self.seeker_profile = JobSeekerProfile.objects.create(
            user=self.seeker,
            headline='Backend Engineer',
            experience_years=2,
        )

    def tearDown(self):
        shutil.rmtree(self.temp_dir, ignore_errors=True)

    def _auth(self, email):
        res = self.client.post(reverse('login'), {'email': email, 'password': 'Password!123'}, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_recruiter_company_job_applicants_and_interviews(self):
        with override_settings(PRIVATE_STORAGE_ROOT=self.temp_dir):
            self._auth('recruiter_a@example.com')

            # Cannot post job before creating company
            no_company_res = self.client.post(
                reverse('recruiter-job-list-create'),
                {
                    'title': 'Django Developer',
                    'description': 'Build APIs',
                    'responsibilities': 'Write code',
                    'qualifications': 'Python',
                    'location': 'Pune',
                    'application_deadline': str(timezone.localdate() + timedelta(days=15)),
                },
                format='json',
            )
            self.assertEqual(no_company_res.status_code, status.HTTP_400_BAD_REQUEST)

            # Create company profile (is_verified cannot be spoofed)
            comp_res = self.client.post(
                reverse('recruiter-company'),
                {
                    'name': 'FinEdge Solutions',
                    'industry': 'FinTech',
                    'location': 'Mumbai',
                    'description': 'Digital payment systems.',
                    'contact_email': 'careers@finedge.example',
                    'company_size': '51-200',
                    'is_verified': True,
                },
                format='json',
            )
            self.assertEqual(comp_res.status_code, status.HTTP_201_CREATED)
            self.assertFalse(comp_res.data['company']['is_verified'])

            # Create a job posting
            job_res = self.client.post(
                reverse('recruiter-job-list-create'),
                {
                    'title': 'Django Backend Engineer',
                    'description': 'Build scalable REST services.',
                    'responsibilities': 'Maintain MySQL schemas.',
                    'qualifications': '2+ years Django.',
                    'location': 'Mumbai',
                    'salary_min': 900000,
                    'salary_max': 1400000,
                    'employment_type': 'FULL_TIME',
                    'experience_level': 'MID',
                    'required_skills': ['Python', 'Django', 'MySQL'],
                    'vacancies': 2,
                    'application_deadline': str(timezone.localdate() + timedelta(days=30)),
                },
                format='json',
            )
            self.assertEqual(job_res.status_code, status.HTTP_201_CREATED)
            job_id = job_res.data['id']

            # Candidate uploads resume and applies
            self._auth('applicant@example.com')
            pdf_file = SimpleUploadedFile('kiran.pdf', _valid_pdf(), content_type='application/pdf')
            self.client.post(reverse('job-seeker-resume-upload'), {'file': pdf_file}, format='multipart')
            apply_res = self.client.post(reverse('job-apply', args=[job_id]), {'cover_letter': 'Hello!'}, format='json')
            self.assertEqual(apply_res.status_code, status.HTTP_201_CREATED)
            app_id = apply_res.data['application_id']

            # Recruiter B must NOT access Recruiter A's job, applicant, or resume
            self._auth('recruiter_b@example.com')
            self.assertEqual(
                self.client.get(reverse('recruiter-job-detail', args=[job_id])).status_code,
                status.HTTP_404_NOT_FOUND,
            )
            self.assertEqual(
                self.client.get(reverse('recruiter-applicant-detail', args=[app_id])).status_code,
                status.HTTP_404_NOT_FOUND,
            )
            self.assertEqual(
                self.client.get(reverse('recruiter-applicant-resume', args=[app_id])).status_code,
                status.HTTP_404_NOT_FOUND,
            )
            self.assertEqual(
                self.client.patch(
                    reverse('recruiter-application-status', args=[app_id]),
                    {'status': 'SHORTLISTED'},
                    format='json',
                ).status_code,
                status.HTTP_404_NOT_FOUND,
            )

            # Recruiter A views applicants, downloads resume, shortlists, and schedules interview
            self._auth('recruiter_a@example.com')
            applicants_res = self.client.get(reverse('recruiter-applicant-list'))
            self.assertEqual(applicants_res.status_code, status.HTTP_200_OK)
            self.assertEqual(applicants_res.data['count'], 1)

            dl_res = self.client.get(reverse('recruiter-applicant-resume', args=[app_id]))
            self.assertEqual(dl_res.status_code, status.HTTP_200_OK)
            self.assertEqual(dl_res['Content-Type'], 'application/pdf')

            shortlist_res = self.client.patch(
                reverse('recruiter-application-status', args=[app_id]),
                {'status': 'SHORTLISTED', 'recruiter_notes': 'Strong Django match.'},
                format='json',
            )
            self.assertEqual(shortlist_res.status_code, status.HTTP_200_OK)
            self.assertEqual(shortlist_res.data['application']['status'], 'SHORTLISTED')

            interview_res = self.client.post(
                reverse('recruiter-interview-list-create'),
                {
                    'application': app_id,
                    'interview_date': str(date.today() + timedelta(days=5)),
                    'interview_time': '11:30:00',
                    'mode': 'ONLINE',
                    'meeting_link_or_location': 'https://meet.example.com/hirehub-123',
                    'instructions': 'Be ready for live coding.',
                },
                format='json',
            )
            self.assertEqual(interview_res.status_code, status.HTTP_201_CREATED)
            self.assertEqual(
                JobApplication.objects.get(id=app_id).status,
                JobApplication.Status.INTERVIEW_SCHEDULED,
            )
            self.assertTrue(
                Notification.objects.filter(
                    recipient=self.seeker,
                    notification_type=Notification.Type.INTERVIEW_SCHEDULED,
                ).exists()
            )

            # Candidate can view scheduled interview
            self._auth('applicant@example.com')
            seeker_interviews = self.client.get(reverse('job-seeker-interviews'))
            self.assertEqual(seeker_interviews.status_code, status.HTTP_200_OK)
            self.assertEqual(seeker_interviews.data['count'], 1)
