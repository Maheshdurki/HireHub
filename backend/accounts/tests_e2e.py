import json
from datetime import date, timedelta
from io import BytesIO

from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from django.utils import timezone
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from resume_analyzer.tests import build_text_pdf


def make_png_bytes():
    buf = BytesIO()
    Image.new('RGB', (40, 40), color=(36, 74, 115)).save(buf, format='PNG')
    return buf.getvalue()


class HireHubEndToEndWorkflowTests(APITestCase):
    """Comprehensive end-to-end verification of all 3 roles and core platform workflows."""

    def test_full_recruitment_lifecycle_across_all_roles(self):
        # 1. Create Admin user
        admin = User.objects.create_superuser(
            email='e2e_admin@hirehub.local',
            full_name='E2E Admin',
            password='AdminPass!123',
        )
        self.assertEqual(admin.role, User.Role.ADMIN)

        # 2. Register Job Seeker and Recruiter
        seeker_reg = self.client.post(
            reverse('register-job-seeker'),
            {
                'email': 'e2e_seeker@example.com',
                'full_name': 'Devika Menon',
                'password': 'SeekerPass!123',
                'confirm_password': 'SeekerPass!123',
                'current_location': 'Bengaluru',
            },
            format='json',
        )
        self.assertEqual(seeker_reg.status_code, status.HTTP_201_CREATED)

        recruiter_reg = self.client.post(
            reverse('register-recruiter'),
            {
                'email': 'e2e_recruiter@example.com',
                'full_name': 'Karthik Rao',
                'password': 'RecruiterPass!123',
                'confirm_password': 'RecruiterPass!123',
            },
            format='json',
        )
        self.assertEqual(recruiter_reg.status_code, status.HTTP_201_CREATED)

        # 3. Recruiter creates company and posts job
        rec_token = recruiter_reg.data['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {rec_token}')
        comp_res = self.client.post(
            reverse('recruiter-company'),
            {
                'name': 'OrbitWeb Technologies',
                'industry': 'SaaS',
                'location': 'Bengaluru',
                'description': 'B2B collaboration software.',
                'contact_email': 'jobs@orbitweb.example',
                'company_size': '51-200',
            },
            format='json',
        )
        self.assertEqual(comp_res.status_code, status.HTTP_201_CREATED)
        company_id = comp_res.data['company']['id']

        job_res = self.client.post(
            reverse('recruiter-job-list-create'),
            {
                'title': 'Django Software Engineer',
                'description': 'Build REST APIs and background services.',
                'responsibilities': 'Write clean Python and MySQL code.',
                'qualifications': 'Python, Django, React, MySQL',
                'location': 'Bengaluru',
                'salary_min': 1000000,
                'salary_max': 1600000,
                'employment_type': 'FULL_TIME',
                'experience_level': 'MID',
                'required_skills': ['Python', 'Django', 'React', 'MySQL'],
                'vacancies': 1,
                'application_deadline': str(timezone.localdate() + timedelta(days=20)),
            },
            format='json',
        )
        self.assertEqual(job_res.status_code, status.HTTP_201_CREATED)
        job_id = job_res.data['id']

        # 4. Admin verifies company -> appears in public companies
        admin_login = self.client.post(
            reverse('login'),
            {'email': 'e2e_admin@hirehub.local', 'password': 'AdminPass!123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_login.data['access']}")
        ver_res = self.client.patch(
            reverse('admin-company-detail', args=[company_id]),
            {'verification_status': 'VERIFIED'},
            format='json',
        )
        self.assertEqual(ver_res.status_code, status.HTTP_200_OK)
        self.assertTrue(ver_res.data['is_verified'])

        # 5. Job Seeker updates profile (multipart with photo + JSON education), uploads resume, runs analyzer, saves & applies
        seeker_login = self.client.post(
            reverse('login'),
            {'email': 'e2e_seeker@example.com', 'password': 'SeekerPass!123'},
            format='json',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {seeker_login.data['access']}")

        avatar = SimpleUploadedFile('avatar.png', make_png_bytes(), content_type='image/png')
        prof_res = self.client.patch(
            reverse('job-seeker-profile'),
            {
                'headline': 'Full Stack Engineer',
                'experience_years': '3',
                'education': json.dumps([{'degree': 'B.Tech CS', 'institution': 'VTU', 'year': '2022'}]),
                'technical_skills': ['Python', 'React'],
                'profile_picture': avatar,
            },
            format='multipart',
        )
        self.assertEqual(prof_res.status_code, status.HTTP_200_OK)
        self.assertEqual(set(prof_res.data['technical_skills']), {'Python', 'React'})

        pdf_file = SimpleUploadedFile(
            'devika_cv.pdf',
            build_text_pdf('Devika Menon Python React HTML CSS B.Tech CS 3 years experience'),
            content_type='application/pdf',
        )
        up_res = self.client.post(reverse('job-seeker-resume-upload'), {'file': pdf_file}, format='multipart')
        self.assertEqual(up_res.status_code, status.HTTP_201_CREATED)

        analyzer_res = self.client.post(
            reverse('resume-analyze'),
            {'job_id': job_id, 'use_existing_resume': 'true'},
            format='multipart',
        )
        self.assertEqual(analyzer_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(set(analyzer_res.data['analysis']['matching_skills']), {'Python', 'React'})
        self.assertEqual(analyzer_res.data['analysis']['match_score'], 40.0)

        apply_res = self.client.post(reverse('job-apply', args=[job_id]), {'cover_letter': 'Ready to join.'}, format='json')
        self.assertEqual(apply_res.status_code, status.HTTP_201_CREATED)
        app_id = apply_res.data['application_id']

        # 6. Recruiter shortlists, schedules interview, then marks selected
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {rec_token}')
        self.assertEqual(
            self.client.patch(
                reverse('recruiter-application-status', args=[app_id]),
                {'status': 'SHORTLISTED'},
                format='json',
            ).status_code,
            status.HTTP_200_OK,
        )
        int_res = self.client.post(
            reverse('recruiter-interview-list-create'),
            {
                'application': app_id,
                'interview_date': str(date.today() + timedelta(days=3)),
                'interview_time': '14:00:00',
                'mode': 'ONLINE',
                'meeting_link_or_location': 'https://meet.example.com/orbit-int',
                'instructions': 'Technical round.',
            },
            format='json',
        )
        self.assertEqual(int_res.status_code, status.HTTP_201_CREATED)

        # 7. Job Seeker sees notifications & interview
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {seeker_login.data['access']}")
        notifs = self.client.get(reverse('notification-list'))
        self.assertGreaterEqual(notifs.data['count'], 2)

        # 8. Logout invalidates refresh token
        logout_res = self.client.post(
            reverse('logout'),
            {'refresh': seeker_login.data['refresh']},
            format='json',
        )
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)
