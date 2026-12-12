from rest_framework import serializers

from .models import ResumeAnalysis


class ResumeAnalysisSerializer(serializers.ModelSerializer):
    """Serializer for stored resume analysis records."""

    job_title = serializers.CharField(source='job.title', read_only=True, default=None)
    company_name = serializers.CharField(source='job.company.name', read_only=True, default=None)

    class Meta:
        model = ResumeAnalysis
        fields = [
            'id',
            'job',
            'job_title',
            'company_name',
            'resume_filename',
            'extracted_skills',
            'extracted_education',
            'extracted_experience',
            'matching_skills',
            'missing_skills',
            'match_score',
            'suggestions',
            'created_at',
        ]
