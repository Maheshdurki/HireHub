from rest_framework import serializers

from .models import Interview


class InterviewSerializer(serializers.ModelSerializer):
    """Serializer for scheduled candidate interviews."""

    job_id = serializers.IntegerField(source='application.job.id', read_only=True)
    job_title = serializers.CharField(source='application.job.title', read_only=True)
    company_name = serializers.CharField(source='application.job.company.name', read_only=True)
    candidate_name = serializers.CharField(source='application.job_seeker.user.full_name', read_only=True)
    candidate_email = serializers.CharField(source='application.job_seeker.user.email', read_only=True)
    mode_display = serializers.CharField(source='get_mode_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Interview
        fields = [
            'id',
            'application',
            'job_id',
            'job_title',
            'company_name',
            'candidate_name',
            'candidate_email',
            'interview_date',
            'interview_time',
            'mode',
            'mode_display',
            'meeting_link_or_location',
            'instructions',
            'status',
            'status_display',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
