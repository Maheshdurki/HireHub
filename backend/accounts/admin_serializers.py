from rest_framework import serializers

from accounts.models import User
from applications.models import JobApplication
from companies.models import Company
from companies.serializers import CompanySerializer
from jobs.models import Job, JobReport
from recruiters.models import RecruiterProfile


class AdminUserSerializer(serializers.ModelSerializer):
    """Administrator view of user accounts with role profile summary."""

    profile_summary = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'id',
            'email',
            'full_name',
            'role',
            'is_active',
            'created_at',
            'updated_at',
            'profile_summary',
        ]
        read_only_fields = ['id', 'email', 'role', 'created_at', 'updated_at']

    def get_profile_summary(self, obj):
        if obj.role == User.Role.JOB_SEEKER:
            profile = getattr(obj, 'job_seeker_profile', None)
            if not profile:
                return None
            return {
                'headline': profile.headline,
                'current_location': profile.current_location,
                'experience_years': profile.experience_years,
                'has_resume': hasattr(profile, 'resume'),
                'applications_count': profile.applications.count(),
            }
        if obj.role == User.Role.RECRUITER:
            profile = getattr(obj, 'recruiter_profile', None)
            if not profile:
                return None
            return {
                'designation': profile.designation,
                'approval_status': profile.approval_status,
                'company_name': profile.company.name if profile.company else None,
                'jobs_count': profile.jobs.count(),
            }
        return None


class AdminRecruiterSerializer(serializers.ModelSerializer):
    """Administrator view and moderation controls for Recruiter accounts."""

    user_id = serializers.IntegerField(source='user.id', read_only=True)
    full_name = serializers.CharField(source='user.full_name', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    is_active = serializers.BooleanField(source='user.is_active', read_only=True)
    company_id = serializers.IntegerField(source='company.id', read_only=True, default=None)
    company_name = serializers.CharField(source='company.name', read_only=True, default=None)
    company_verified = serializers.BooleanField(source='company.is_verified', read_only=True, default=False)
    total_jobs = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = RecruiterProfile
        fields = [
            'id',
            'user_id',
            'full_name',
            'email',
            'is_active',
            'designation',
            'phone_number',
            'approval_status',
            'company_id',
            'company_name',
            'company_verified',
            'total_jobs',
            'created_at',
        ]


class AdminCompanySerializer(CompanySerializer):
    """Administrator company management and verification serializer."""

    total_jobs = serializers.IntegerField(read_only=True, default=0)

    class Meta(CompanySerializer.Meta):
        fields = CompanySerializer.Meta.fields + ['total_jobs', 'verified_at']
        read_only_fields = ['id', 'slug', 'created_at', 'updated_at', 'verified_at', 'total_jobs']


class AdminJobSerializer(serializers.ModelSerializer):
    """Administrator view and moderation controls for all job postings."""

    company_name = serializers.CharField(source='company.name', read_only=True)
    recruiter_name = serializers.CharField(source='recruiter.user.full_name', read_only=True)
    recruiter_email = serializers.EmailField(source='recruiter.user.email', read_only=True)
    total_applicants = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Job
        fields = [
            'id',
            'title',
            'company',
            'company_name',
            'recruiter_name',
            'recruiter_email',
            'location',
            'employment_type',
            'experience_level',
            'status',
            'is_active',
            'is_approved',
            'application_deadline',
            'total_applicants',
            'created_at',
        ]
        read_only_fields = ['id', 'company', 'created_at']


class AdminApplicationSerializer(serializers.ModelSerializer):
    """Read-only administrator monitoring view of job applications."""

    job_id = serializers.IntegerField(source='job.id', read_only=True)
    job_title = serializers.CharField(source='job.title', read_only=True)
    company_id = serializers.IntegerField(source='job.company.id', read_only=True)
    company_name = serializers.CharField(source='job.company.name', read_only=True)
    candidate_name = serializers.CharField(source='job_seeker.user.full_name', read_only=True)
    candidate_email = serializers.EmailField(source='job_seeker.user.email', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = JobApplication
        fields = [
            'id',
            'job_id',
            'job_title',
            'company_id',
            'company_name',
            'candidate_name',
            'candidate_email',
            'status',
            'status_display',
            'applied_at',
            'updated_at',
        ]


class AdminJobReportSerializer(serializers.ModelSerializer):
    """Administrator moderation serializer for reported job postings."""

    job_title = serializers.CharField(source='job.title', read_only=True)
    company_name = serializers.CharField(source='job.company.name', read_only=True)
    job_is_active = serializers.BooleanField(source='job.is_active', read_only=True)
    reported_by_email = serializers.EmailField(source='reported_by.email', read_only=True)

    class Meta:
        model = JobReport
        fields = [
            'id',
            'job',
            'job_title',
            'company_name',
            'job_is_active',
            'reported_by_email',
            'reason',
            'details',
            'status',
            'admin_notes',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'job', 'reported_by_email', 'reason', 'details', 'created_at', 'updated_at']
