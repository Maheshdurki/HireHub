from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from .models import Notification


class NotificationsTests(APITestCase):
    """Tests for notification listing, unread counts, mark read, and admin announcements."""

    def setUp(self):
        self.admin = User.objects.create_superuser(
            email='admin_notif@example.com',
            full_name='Admin User',
            password='Password!123',
        )
        self.seeker = User.objects.create_user(
            email='seeker_notif@example.com',
            full_name='Seeker User',
            password='Password!123',
            role=User.Role.JOB_SEEKER,
        )
        self.other = User.objects.create_user(
            email='other_notif@example.com',
            full_name='Other User',
            password='Password!123',
            role=User.Role.JOB_SEEKER,
        )
        self.notif = Notification.objects.create(
            recipient=self.seeker,
            title='Shortlisted',
            message='You were shortlisted.',
            notification_type=Notification.Type.SHORTLISTED,
        )

    def _auth(self, email):
        res = self.client.post(reverse('login'), {'email': email, 'password': 'Password!123'}, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_notification_ownership_and_read_flow(self):
        # Other user cannot mark seeker's notification read
        self._auth('other_notif@example.com')
        res = self.client.patch(reverse('notification-mark-read', args=[self.notif.id]))
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

        # Seeker checks unread count and marks read
        self._auth('seeker_notif@example.com')
        unread = self.client.get(reverse('notification-unread-count'))
        self.assertEqual(unread.data['unread_count'], 1)

        mark = self.client.patch(reverse('notification-mark-read', args=[self.notif.id]))
        self.assertEqual(mark.status_code, status.HTTP_200_OK)
        self.assertTrue(mark.data['is_read'])

        # Admin broadcasts announcement to job seekers
        self._auth('admin_notif@example.com')
        ann = self.client.post(
            reverse('admin-announcement'),
            {'title': 'Maintenance Notice', 'message': 'Scheduled update tonight.', 'target_role': 'JOB_SEEKER'},
            format='json',
        )
        self.assertEqual(ann.status_code, status.HTTP_201_CREATED)
        self.assertEqual(ann.data['recipient_count'], 2)
