from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    """Serializer for user notifications."""

    type_display = serializers.CharField(source='get_notification_type_display', read_only=True)

    class Meta:
        model = Notification
        fields = [
            'id',
            'title',
            'message',
            'notification_type',
            'type_display',
            'related_url',
            'is_read',
            'created_at',
        ]
        read_only_fields = fields


class AdminAnnouncementSerializer(serializers.Serializer):
    """Validates platform-wide or role-targeted admin announcements."""

    TARGET_CHOICES = [
        ('ALL', 'All Active Users'),
        ('JOB_SEEKER', 'Job Seekers'),
        ('RECRUITER', 'Recruiters'),
    ]

    title = serializers.CharField(max_length=200)
    message = serializers.CharField(max_length=2000)
    target_role = serializers.ChoiceField(choices=TARGET_CHOICES, default='ALL')
