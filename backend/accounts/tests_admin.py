from datetime import timedelta

from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from applications.models import JobApplication
from companies.models import Company
from job_seekers.models import JobSeekerProfile
from jobs.models import Job, JobReport
from recruiters.models import RecruiterProfile


class AdminModuleTests(APITestCase):
    """Tests for admin authorization, analytics, company verification, user/job moderation, and reports."""

    def setUp(self):
        self.admin_user = User.objects.create_superuser(
            email='admin@hirehub.local',
            full_name='Platform Admin',
            password='AdminPassword!123',
        )
        self.seeker_user = User.objects.create_user(
            email='seeker_admin_test@example.com',
            full_name='Meera Nair',
            password='Password!123',
            role=User.Role.JOB_SEEKER,
        )
        self.seeker_profile = JobSeekerProfile.objects.create(user=self.seeker_user)

        self.recruiter_user = User.objects.create_user(
            email='recruiter_admin_test@example.com',
            full_name='Arjun Mehta',
            password='Password!123',
            role=User.Role.RECRUITER,
        )
        self.company = Company.objects.create(
            name='Apex Cloud Corp',
            industry='Cloud',
            location='Chennai',
            description='Cloud infrastructure.',
            contact_email='hr@apexcloud.example',
            is_verified=False,
        )
        self.recruiter_profile = RecruiterProfile.objects.create(
            user=self.recruiter_user,
            company=self.company,
        )
        self.job = Job.objects.create(
            recruiter=self.recruiter_profile,
            company=self.company,
            title='DevOps Engineer',
            description='Manage CI/CD and Kubernetes.',
            responsibilities='Automate deployments.',
            qualifications='Docker, Linux.',
            location='Chennai',
            application_deadline=timezone.localdate() + timedelta(days=15),
        )
        self.application = JobApplication.objects.create(
            job=self.job,
            job_seeker=self.seeker_profile,
            status=JobApplication.Status.SELECTED,
        )
        self.report = JobReport.objects.create(
            job=self.job,
            reported_by=self.seeker_user,
            reason='Unclear salary details',
            details='Requested clarification.',
        )

    def _auth(self, email, password):
        res = self.client.post(reverse('login'), {'email': email, 'password': password}, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_non_admin_blocked_from_admin_endpoints(self):
        self._auth('seeker_admin_test@example.com', 'Password!123')
        self.assertEqual(self.client.get(reverse('admin-dashboard')).status_code, status.HTTP_403_FORBIDDEN)

        self._auth('recruiter_admin_test@example.com', 'Password!123')
        self.assertEqual(self.client.get(reverse('admin-users-list' if False else 'admin-user-list')).status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_dashboard_verification_and_moderation(self):
        self._auth('admin@hirehub.local', 'AdminPassword!123')

        # Dashboard metrics & analytics
        dash = self.client.get(reverse('admin-dashboard'))
        self.assertEqual(dash.status_code, status.HTTP_200_OK)
        self.assertEqual(dash.data['metrics']['total_job_seekers'], 1)
        self.assertEqual(dash.data['metrics']['selected_candidates'], 1)
        self.assertEqual(dash.data['analytics']['selection_statistics']['selection_rate_percent'], 100.0)

        # Verify company -> appears in public verified companies list
        verify_res = self.client.patch(
            reverse('admin-company-detail', args=[self.company.id]),
            {'verification_status': 'VERIFIED'},
            format='json',
        )
        self.assertEqual(verify_res.status_code, status.HTTP_200_OK)
        self.assertTrue(verify_res.data['is_verified'])

        public_companies = self.client.get(reverse('public-company-list'))
        self.assertEqual(public_companies.data['count'], 1)

        # Cannot deactivate self
        self_deact = self.client.patch(
            reverse('admin-user-detail', args=[self.admin_user.id]),
            {'is_active': False},
            format='json',
        )
        self.assertEqual(self_deact.status_code, status.HTTP_400_BAD_REQUEST)

        # Deactivate job seeker account
        deact_res = self.client.patch(
            reverse('admin-user-detail', args=[self.seeker_user.id]),
            {'is_active': False},
            format='json',
        )
        self.assertEqual(deact_res.status_code, status.HTTP_200_OK)
        self.assertFalse(deact_res.data['is_active'])

        # Resolve report and deactivate job
        rep_res = self.client.patch(
            reverse('admin-report-detail', args=[self.report.id]),
            {'status': 'RESOLVED', 'admin_notes': 'Deactivated pending edit.', 'deactivate_job': True},
            format='json',
        )
        self.assertEqual(rep_res.status_code, status.HTTP_200_OK)
        self.job.refresh_from_db()
        self.assertFalse(self.job.is_active)

        # Monitor applications
        apps_res = self.client.get(reverse('admin-application-list'))
        self.assertEqual(apps_res.status_code, status.HTTP_200_OK)
        self.assertEqual(apps_res.data['count'], 1)
