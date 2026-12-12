from PIL import Image
from django.conf import settings
from rest_framework import serializers

from applications.models import JobApplication
from companies.models import Company
from companies.serializers import CompanySerializer
from interviews.models import Interview
from job_seekers.serializers import JobSeekerProfileSerializer
from jobs.models import Job
from jobs.serializers import SkillNamesField
from jobs.utils import sync_skills_from_names
from .models import RecruiterProfile


class RecruiterProfileSerializer(serializers.ModelSerializer):
    """Recruiter account and linked company summary."""

    full_name = serializers.CharField(source='user.full_name', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    company = CompanySerializer(read_only=True)

    class Meta:
        model = RecruiterProfile
        fields = [
            'id',
            'full_name',
            'email',
            'designation',
            'phone_number',
            'approval_status',
            'company',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'approval_status', 'created_at', 'updated_at']


class RecruiterCompanySerializer(CompanySerializer):
    """Allows recruiters to create or update their company without altering verification fields."""

    def validate_logo(self, value):
        if value is None:
            return value
        if value.size > settings.MAX_IMAGE_SIZE_BYTES:
            raise serializers.ValidationError('Company logo must not exceed 2 MB.')
        try:
            img = Image.open(value)
            img.verify()
            value.seek(0)
        except Exception as exc:
            raise serializers.ValidationError('Uploaded logo must be a valid image file.') from exc
        return value


class RecruiterJobSerializer(serializers.ModelSerializer):
    """Serializer for recruiters creating, editing, and managing job postings."""

    company_name = serializers.CharField(source='company.name', read_only=True)
    required_skills = SkillNamesField(required=False)
    total_applicants = serializers.IntegerField(read_only=True, default=0)
    employment_type_display = serializers.CharField(source='get_employment_type_display', read_only=True)
    experience_level_display = serializers.CharField(source='get_experience_level_display', read_only=True)

    class Meta:
        model = Job
        fields = [
            'id',
            'title',
            'description',
            'responsibilities',
            'qualifications',
            'company',
            'company_name',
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
            'total_applicants',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'company', 'is_approved', 'total_applicants', 'created_at', 'updated_at']

    def validate(self, attrs):
        salary_min = attrs.get('salary_min', getattr(self.instance, 'salary_min', None))
        salary_max = attrs.get('salary_max', getattr(self.instance, 'salary_max', None))
        if salary_min is not None and salary_max is not None and salary_max < salary_min:
            raise serializers.ValidationError({'salary_max': 'Maximum salary must be greater than or equal to minimum salary.'})

        vacancies = attrs.get('vacancies', getattr(self.instance, 'vacancies', 1))
        if vacancies < 1:
            raise serializers.ValidationError({'vacancies': 'Number of vacancies must be at least 1.'})
        return attrs

    def create(self, validated_data):
        skills_data = validated_data.pop('required_skills', [])
        job = Job.objects.create(**validated_data)
        if skills_data:
            job.required_skills.set(sync_skills_from_names(skills_data))
        return job

    def update(self, instance, validated_data):
        skills_data = validated_data.pop('required_skills', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if skills_data is not None:
            instance.required_skills.set(sync_skills_from_names(skills_data))
        return instance


class RecruiterApplicantSerializer(serializers.ModelSerializer):
    """Recruiter view of a candidate application including profile summary."""

    job_id = serializers.IntegerField(source='job.id', read_only=True)
    job_title = serializers.CharField(source='job.title', read_only=True)
    candidate_name = serializers.CharField(source='job_seeker.user.full_name', read_only=True)
    candidate_email = serializers.EmailField(source='job_seeker.user.email', read_only=True)
    experience_years = serializers.IntegerField(source='job_seeker.experience_years', read_only=True)
    skills = serializers.SerializerMethodField()
    has_resume = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    candidate_profile = JobSeekerProfileSerializer(source='job_seeker', read_only=True)

    class Meta:
        model = JobApplication
        fields = [
            'id',
            'job_id',
            'job_title',
            'candidate_name',
            'candidate_email',
            'experience_years',
            'skills',
            'has_resume',
            'resume_original_filename',
            'cover_letter',
            'status',
            'status_display',
            'recruiter_notes',
            'applied_at',
            'updated_at',
            'candidate_profile',
        ]

    def get_skills(self, obj):
        return [skill.name for skill in obj.job_seeker.skills.all()]

    def get_has_resume(self, obj):
        resume = obj.resume or getattr(obj.job_seeker, 'resume', None)
        return bool(resume and resume.file)


class ApplicationStatusUpdateSerializer(serializers.Serializer):
    """Validates status transition and optional notes for a candidate application."""

    status = serializers.ChoiceField(choices=JobApplication.Status.choices)
    recruiter_notes = serializers.CharField(required=False, allow_blank=True, max_length=2000)


class RecruiterInterviewCreateSerializer(serializers.ModelSerializer):
    """Creates or updates an interview owned by the authenticated recruiter."""

    class Meta:
        model = Interview
        fields = [
            'id',
            'application',
            'interview_date',
            'interview_time',
            'mode',
            'meeting_link_or_location',
            'instructions',
            'status',
        ]
        read_only_fields = ['id']

    def validate_application(self, application):
        request = self.context.get('request')
        recruiter_profile = request.user.recruiter_profile
        if application.job.recruiter_id != recruiter_profile.id:
            raise serializers.ValidationError('You can only schedule interviews for applications to your own jobs.')
        return application
