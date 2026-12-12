from rest_framework import serializers

from .models import JobApplication


class JobSeekerApplicationSerializer(serializers.ModelSerializer):
    """Candidate-facing view of a submitted job application."""

    job_id = serializers.IntegerField(source='job.id', read_only=True)
    job_title = serializers.CharField(source='job.title', read_only=True)
    company_id = serializers.IntegerField(source='job.company.id', read_only=True)
    company_name = serializers.CharField(source='job.company.name', read_only=True)
    location = serializers.CharField(source='job.location', read_only=True)
    employment_type = serializers.CharField(source='job.get_employment_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = JobApplication
        fields = [
            'id',
            'job_id',
            'job_title',
            'company_id',
            'company_name',
            'location',
            'employment_type',
            'resume_original_filename',
            'cover_letter',
            'status',
            'status_display',
            'applied_at',
            'updated_at',
        ]
