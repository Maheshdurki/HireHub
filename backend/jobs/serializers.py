from django.utils import timezone
from rest_framework import serializers

from .models import Job, JobReport, SavedJob, Skill


class SkillNamesField(serializers.ListField):
    """Handles ManyToMany Skill relations cleanly as a list of skill name strings."""

    child = serializers.CharField(max_length=80)

    def to_representation(self, data):
        if hasattr(data, 'all'):
            return [skill.name for skill in data.all()]
        return super().to_representation(data)


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = ['id', 'name', 'slug']


class JobListSerializer(serializers.ModelSerializer):
    """Compact job listing serializer for search, cards, and tables."""

    company_id = serializers.IntegerField(source='company.id', read_only=True)
    company_name = serializers.CharField(source='company.name', read_only=True)
    company_verified = serializers.BooleanField(source='company.is_verified', read_only=True)
    company_logo_url = serializers.SerializerMethodField()
    required_skills = serializers.SerializerMethodField()
    employment_type_display = serializers.CharField(source='get_employment_type_display', read_only=True)
    experience_level_display = serializers.CharField(source='get_experience_level_display', read_only=True)
    is_saved = serializers.SerializerMethodField()
    has_applied = serializers.SerializerMethodField()
    application_status = serializers.SerializerMethodField()
    is_expired = serializers.SerializerMethodField()

    class Meta:
        model = Job
        fields = [
            'id',
            'title',
            'company_id',
            'company_name',
            'company_verified',
            'company_logo_url',
            'location',
            'salary_min',
            'salary_max',
            'employment_type',
            'employment_type_display',
            'experience_level',
            'experience_level_display',
            'experience_years_min',
            'required_skills',
            'category',
            'vacancies',
            'application_deadline',
            'status',
            'is_active',
            'is_approved',
            'is_expired',
            'is_saved',
            'has_applied',
            'application_status',
            'created_at',
        ]

    def get_company_logo_url(self, obj):
        if not obj.company.logo:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.company.logo.url)
        return obj.company.logo.url

    def get_required_skills(self, obj):
        return [skill.name for skill in obj.required_skills.all()]

    def get_is_expired(self, obj):
        return obj.application_deadline < timezone.localdate()

    def _get_seeker_profile(self):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated or request.user.role != 'JOB_SEEKER':
            return None
        return getattr(request.user, 'job_seeker_profile', None)

    def get_is_saved(self, obj):
        profile = self._get_seeker_profile()
        if not profile:
            return False
        saved_ids = self.context.get('saved_job_ids')
        if saved_ids is not None:
            return obj.id in saved_ids
        return SavedJob.objects.filter(job_seeker=profile, job=obj).exists()

    def get_has_applied(self, obj):
        profile = self._get_seeker_profile()
        if not profile:
            return False
        applied_map = self.context.get('applied_job_map')
        if applied_map is not None:
            return obj.id in applied_map
        return obj.applications.filter(job_seeker=profile).exists()

    def get_application_status(self, obj):
        profile = self._get_seeker_profile()
        if not profile:
            return None
        applied_map = self.context.get('applied_job_map')
        if applied_map is not None:
            return applied_map.get(obj.id)
        app = obj.applications.filter(job_seeker=profile).first()
        return app.status if app else None


class JobDetailSerializer(JobListSerializer):
    """Full job description and company information for the Job Details page."""

    company_industry = serializers.CharField(source='company.industry', read_only=True)
    company_location = serializers.CharField(source='company.location', read_only=True)
    company_description = serializers.CharField(source='company.description', read_only=True)
    company_website = serializers.CharField(source='company.website', read_only=True)
    company_size = serializers.CharField(source='company.company_size', read_only=True)
    total_applicants = serializers.SerializerMethodField()

    class Meta(JobListSerializer.Meta):
        fields = JobListSerializer.Meta.fields + [
            'description',
            'responsibilities',
            'qualifications',
            'company_industry',
            'company_location',
            'company_description',
            'company_website',
            'company_size',
            'total_applicants',
            'updated_at',
        ]

    def get_total_applicants(self, obj):
        return obj.applications.count()


class SavedJobSerializer(serializers.ModelSerializer):
    """Serializer for saved job bookmarks."""

    job = JobListSerializer(read_only=True)

    class Meta:
        model = SavedJob
        fields = ['id', 'job', 'created_at']


class JobApplySerializer(serializers.Serializer):
    """Optional cover letter submitted when applying for a job."""

    cover_letter = serializers.CharField(required=False, allow_blank=True, max_length=4000)


class JobReportSerializer(serializers.ModelSerializer):
    """Serializer for reporting suspicious or inappropriate job postings."""

    job_title = serializers.CharField(source='job.title', read_only=True)
    company_name = serializers.CharField(source='job.company.name', read_only=True)
    reported_by_email = serializers.CharField(source='reported_by.email', read_only=True)

    class Meta:
        model = JobReport
        fields = [
            'id',
            'job',
            'job_title',
            'company_name',
            'reported_by_email',
            'reason',
            'details',
            'status',
            'admin_notes',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'job', 'reported_by_email', 'status', 'admin_notes', 'created_at', 'updated_at']
