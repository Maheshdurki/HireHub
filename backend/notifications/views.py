from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdminRole
from .models import Notification
from .serializers import AdminAnnouncementSerializer, NotificationSerializer


class NotificationListView(generics.ListAPIView):
    """GET /api/notifications/ - List authenticated user's notifications."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = NotificationSerializer

    def get_queryset(self):
        queryset = Notification.objects.filter(recipient=self.request.user).order_by('-created_at')
        unread_only = self.request.query_params.get('unread_only', '').lower() == 'true'
        if unread_only:
            queryset = queryset.filter(is_read=False)
        return queryset


class NotificationUnreadCountView(APIView):
    """GET /api/notifications/unread-count/ - Return unread notification count."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        count = Notification.objects.filter(recipient=request.user, is_read=False).count()
        return Response({'unread_count': count})


class MarkNotificationReadView(APIView):
    """PATCH /api/notifications/{id}/read/ - Mark a specific notification as read."""

    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        notification = get_object_or_404(Notification, pk=pk, recipient=request.user)
        if not notification.is_read:
            notification.is_read = True
            notification.save(update_fields=['is_read', 'updated_at'])
        return Response(NotificationSerializer(notification).data)


class MarkAllNotificationsReadView(APIView):
    """POST /api/notifications/mark-all-read/ - Mark all unread notifications as read."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        updated = Notification.objects.filter(recipient=request.user, is_read=False).update(is_read=True)
        return Response({'message': 'All notifications marked as read.', 'marked_count': updated})


class AdminAnnouncementView(APIView):
    """POST /api/notifications/announcements/ - Broadcast an announcement from Admin."""

    permission_classes = [IsAdminRole]

    def post(self, request):
        serializer = AdminAnnouncementSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        target_role = serializer.validated_data['target_role']
        title = serializer.validated_data['title']
        message = serializer.validated_data['message']

        users_qs = User.objects.filter(is_active=True)
        if target_role != 'ALL':
            users_qs = users_qs.filter(role=target_role)

        notifications = [
            Notification(
                recipient=user,
                title=title,
                message=message,
                notification_type=Notification.Type.ANNOUNCEMENT,
            )
            for user in users_qs
        ]
        Notification.objects.bulk_create(notifications)
        return Response(
            {'message': f'Announcement sent to {len(notifications)} user(s).', 'recipient_count': len(notifications)},
            status=status.HTTP_201_CREATED,
        )
