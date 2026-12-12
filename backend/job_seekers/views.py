import os
from io import BytesIO

from django.db import transaction
from django.db.models import Q
from django.http import FileResponse
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsJobSeeker
from applications.models import JobApplication
from applications.serializers import JobSeekerApplicationSerializer
from interviews.models import Interview
from interviews.serializers import InterviewSerializer
from jobs.models import Job, SavedJob
from jobs.serializers import JobListSerializer, SavedJobSerializer
from .models import JobSeekerProfile, Resume
from .serializers import (
    JobSeekerProfileSerializer,
    ResumeSerializer,
    validate_and_extract_pdf,
)


class JobSeekerProfileView(generics.RetrieveUpdateAPIView):
    """GET/PUT/PATCH /api/job-seekers/profile/ - View or update own Job Seeker profile."""

    permission_classes = [IsJobSeeker]
    serializer_class = JobSeekerProfileSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get_object(self):
        profile, _ = JobSeekerProfile.objects.get_or_create(user=self.request.user)
        return profile


class JobSeekerResumeView(APIView):
    """GET/DELETE /api/job-seekers/resume/ - View metadata or delete own resume."""

    permission_classes = [IsJobSeeker]

    def get(self, request):
        profile = request.user.job_seeker_profile
        resume = getattr(profile, 'resume', None)
        if not resume:
            return Response({'resume': None})
        return Response({'resume': ResumeSerializer(resume).data})

    def delete(self, request):
        profile = request.user.job_seeker_profile
        resume = getattr(profile, 'resume', None)
        if not resume:
            return Response(
                {'detail': 'No resume found to delete.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        old_file = resume.file
        old_name = old_file.name if old_file else None
        storage = old_file.storage if old_file else None
        if old_file:
            old_file.close()
        resume.delete()
        if old_name and storage and storage.exists(old_name):
            storage.delete(old_name)
        return Response({'message': 'Resume deleted successfully.'})


class JobSeekerResumeUploadView(APIView):
    """POST /api/job-seekers/resume/upload/ - Upload or replace private PDF resume."""

    permission_classes = [IsJobSeeker]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        uploaded_file = request.FILES.get('file') or request.FILES.get('resume')
        if not uploaded_file:
            return Response(
                {'detail': 'Please attach a PDF resume file.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        extracted_text = validate_and_extract_pdf(uploaded_file)
        profile = request.user.job_seeker_profile
        existing = getattr(profile, 'resume', None)
        old_file_name = existing.file.name if existing and existing.file else None
        storage = existing.file.storage if existing and existing.file else None

        with transaction.atomic():
            if existing:
                existing.file = uploaded_file
                existing.original_filename = os.path.basename(uploaded_file.name)
                existing.file_size = uploaded_file.size
                existing.extracted_text = extracted_text
                existing.save()
                resume = existing
            else:
                resume = Resume.objects.create(
                    job_seeker=profile,
                    file=uploaded_file,
                    original_filename=os.path.basename(uploaded_file.name),
                    file_size=uploaded_file.size,
                    extracted_text=extracted_text,
                )

        if old_file_name and storage and old_file_name != resume.file.name and storage.exists(old_file_name):
            storage.delete(old_file_name)

        return Response(
            {
                'message': 'Resume uploaded successfully.',
                'resume': ResumeSerializer(resume).data,
            },
            status=status.HTTP_201_CREATED if not existing else status.HTTP_200_OK,
        )


class JobSeekerResumeDownloadView(APIView):
    """GET /api/job-seekers/resume/download/ - Securely stream own PDF resume."""

    permission_classes = [IsJobSeeker]

    def get(self, request):
        profile = request.user.job_seeker_profile
        resume = getattr(profile, 'resume', None)
        if not resume or not resume.file or not resume.file.storage.exists(resume.file.name):
            return Response(
                {'detail': 'Resume file not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        with resume.file.open('rb') as file_handle:
            pdf_buffer = BytesIO(file_handle.read())
        return FileResponse(
            pdf_buffer,
            as_attachment=True,
            filename=resume.original_filename or 'resume.pdf',
            content_type='application/pdf',
        )


class JobSeekerApplicationListView(generics.ListAPIView):
    """GET /api/job-seekers/applications/ - List applications submitted by current job seeker."""

    permission_classes = [IsJobSeeker]
    serializer_class = JobSeekerApplicationSerializer

    def get_queryset(self):
        queryset = (
            JobApplication.objects.filter(job_seeker=self.request.user.job_seeker_profile)
            .select_related('job', 'job__company')
            .order_by('-applied_at')
        )
        status_filter = self.request.query_params.get('status', '').strip()
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        return queryset


class JobSeekerSavedJobListView(generics.ListAPIView):
    """GET /api/job-seekers/saved-jobs/ - List jobs bookmarked by current job seeker."""

    permission_classes = [IsJobSeeker]
    serializer_class = SavedJobSerializer

    def get_serializer_context(self):
        profile = self.request.user.job_seeker_profile
        return {
            'request': self.request,
            'saved_job_ids': set(
                SavedJob.objects.filter(job_seeker=profile).values_list('job_id', flat=True)
            ),
            'applied_job_map': dict(
                JobApplication.objects.filter(job_seeker=profile).values_list('job_id', 'status')
            ),
        }

    def get_queryset(self):
        return (
            SavedJob.objects.filter(job_seeker=self.request.user.job_seeker_profile)
            .select_related('job', 'job__company')
            .prefetch_related('job__required_skills')
            .order_by('-created_at')
        )


class JobSeekerInterviewListView(generics.ListAPIView):
    """GET /api/job-seekers/interviews/ - List interviews scheduled for current job seeker."""

    permission_classes = [IsJobSeeker]
    serializer_class = InterviewSerializer

    def get_queryset(self):
        return (
            Interview.objects.filter(application__job_seeker=self.request.user.job_seeker_profile)
            .select_related('application', 'application__job', 'application__job__company', 'application__job_seeker__user')
            .order_by('interview_date', 'interview_time')
        )


class JobSeekerDashboardView(APIView):
    """GET /api/job-seekers/dashboard/ - Live dashboard metrics and activity for job seeker."""

    permission_classes = [IsJobSeeker]

    def get(self, request):
        profile = request.user.job_seeker_profile
        today = timezone.localdate()

        applications_qs = JobApplication.objects.filter(job_seeker=profile).select_related('job', 'job__company')
        upcoming_interviews_qs = Interview.objects.filter(
            application__job_seeker=profile,
            status__in=[Interview.Status.SCHEDULED, Interview.Status.RESCHEDULED],
            interview_date__gte=today,
        ).select_related('application', 'application__job', 'application__job__company', 'application__job_seeker__user')

        seeker_skill_ids = list(profile.skills.values_list('id', flat=True))
        applied_job_ids = list(applications_qs.values_list('job_id', flat=True))

        recommended_qs = Job.objects.filter(
            status=Job.Status.PUBLISHED,
            is_active=True,
            is_approved=True,
            application_deadline__gte=today,
        ).exclude(id__in=applied_job_ids).select_related('company').prefetch_related('required_skills')

        if seeker_skill_ids:
            matched_jobs = recommended_qs.filter(required_skills__id__in=seeker_skill_ids).distinct()[:4]
            if matched_jobs.exists():
                recommended_jobs = matched_jobs
            else:
                recommended_jobs = recommended_qs[:4]
        else:
            recommended_jobs = recommended_qs[:4]

        job_ctx = {
            'request': request,
            'saved_job_ids': set(SavedJob.objects.filter(job_seeker=profile).values_list('job_id', flat=True)),
            'applied_job_map': dict(applications_qs.values_list('job_id', 'status')),
        }

        return Response({
            'metrics': {
                'total_applications': applications_qs.count(),
                'under_review': applications_qs.filter(status=JobApplication.Status.UNDER_REVIEW).count(),
                'shortlisted': applications_qs.filter(
                    status__in=[JobApplication.Status.SHORTLISTED, JobApplication.Status.INTERVIEW_SCHEDULED]
                ).count(),
                'upcoming_interviews': upcoming_interviews_qs.count(),
                'saved_jobs': SavedJob.objects.filter(job_seeker=profile).count(),
                'has_resume': hasattr(profile, 'resume'),
            },
            'recent_applications': JobSeekerApplicationSerializer(applications_qs[:5], many=True).data,
            'upcoming_interviews': InterviewSerializer(upcoming_interviews_qs[:5], many=True).data,
            'recommended_jobs': JobListSerializer(recommended_jobs, many=True, context=job_ctx).data,
        })
