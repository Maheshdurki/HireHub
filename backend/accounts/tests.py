from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import User


class AccountsAuthTests(APITestCase):
    """Tests for Job Seeker & Recruiter registration, JWT login, logout, and password reset."""

    def test_job_seeker_registration_and_login(self):
        register_url = reverse('register-job-seeker')
        payload = {
            'email': 'seeker@example.com',
            'full_name': 'Asha Verma',
            'password': 'StrongPassword!123',
            'confirm_password': 'StrongPassword!123',
            'current_location': 'Bengaluru',
            'headline': 'Python Backend Developer',
        }
        res = self.client.post(register_url, payload, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['user']['role'], User.Role.JOB_SEEKER)
        self.assertIn('access', res.data)
        self.assertIn('refresh', res.data)

        # Duplicate email rejected
        dup = self.client.post(register_url, payload, format='json')
        self.assertEqual(dup.status_code, status.HTTP_400_BAD_REQUEST)

        # Login with registered credentials
        login_res = self.client.post(
            reverse('login'),
            {'email': 'seeker@example.com', 'password': 'StrongPassword!123'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertIn('access', login_res.data)

        # Access /me/ with Bearer token
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")
        me_res = self.client.get(reverse('current-user'))
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data['email'], 'seeker@example.com')

        # Logout blacklists refresh token
        logout_res = self.client.post(
            reverse('logout'),
            {'refresh': login_res.data['refresh']},
            format='json',
        )
        self.assertEqual(logout_res.status_code, status.HTTP_200_OK)

    def test_recruiter_registration_with_company(self):
        res = self.client.post(
            reverse('register-recruiter'),
            {
                'email': 'hr@acme.example',
                'full_name': 'Ravi Kumar',
                'password': 'RecruiterPass!123',
                'company_name': 'Acme Cloud Systems',
                'industry': 'Cloud Infrastructure',
                'location': 'Hyderabad',
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['user']['role'], User.Role.RECRUITER)
        user = User.objects.get(email='hr@acme.example')
        self.assertEqual(user.recruiter_profile.company.name, 'Acme Cloud Systems')

    def test_forgot_and_reset_password_flow(self):
        User.objects.create_user(
            email='reset@example.com',
            full_name='Reset Tester',
            password='OldPassword!123',
        )
        with self.settings(DEBUG=True):
            forgot_res = self.client.post(
                reverse('forgot-password'),
                {'email': 'reset@example.com'},
                format='json',
            )
            self.assertEqual(forgot_res.status_code, status.HTTP_200_OK)
            token = forgot_res.data.get('debug_reset_token')
            self.assertTrue(token)

        reset_res = self.client.post(
            reverse('reset-password'),
            {
                'token': token,
                'new_password': 'NewStrongPassword!456',
                'confirm_password': 'NewStrongPassword!456',
            },
            format='json',
        )
        self.assertEqual(reset_res.status_code, status.HTTP_200_OK)

        # Login with new password works
        login_res = self.client.post(
            reverse('login'),
            {'email': 'reset@example.com', 'password': 'NewStrongPassword!456'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
