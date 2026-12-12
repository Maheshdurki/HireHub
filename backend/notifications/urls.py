from django.urls import path

from .views import (
    AdminAnnouncementView,
    MarkAllNotificationsReadView,
    MarkNotificationReadView,
    NotificationListView,
    NotificationUnreadCountView,
)

urlpatterns = [
    path('', NotificationListView.as_view(), name='notification-list'),
    path('unread-count/', NotificationUnreadCountView.as_view(), name='notification-unread-count'),
    path('<int:pk>/read/', MarkNotificationReadView.as_view(), name='notification-mark-read'),
    path('mark-all-read/', MarkAllNotificationsReadView.as_view(), name='notification-mark-all-read'),
    path('announcements/', AdminAnnouncementView.as_view(), name='admin-announcement'),
]
