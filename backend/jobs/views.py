from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsJobSeeker
from applications.models import JobApplication
from companies.models import Company
from companies.serializers import CompanySerializer
from notifications.models import Notification
from .models import Job, JobReport, SavedJob
from .serializers import (
    JobApplySerializer,
    JobDetailSerializer,
    JobListSerializer,
    JobReportSerializer,
)


def _seeker_context(request):
    context = {'request': request}
    if request.user.is_authenticated and request.user.role == 'JOB_SEEKER':
        profile = getattr(request.user, 'job_seeker_profile', None)
        if profile:
            context['saved_job_ids'] = set(
                SavedJob.objects.filter(job_seeker=profile).values_list('job_id', flat=True)
            )
            context['applied_job_map'] = dict(
                JobApplication.objects.filter(job_seeker=profile).values_list('job_id', 'status')
            )
    return context


class PublicHomeSummaryView(APIView):
    """GET /api/jobs/home-summary/ - Real database stats, recent jobs, categories, and featured companies."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        today = timezone.localdate()
        active_jobs_qs = Job.objects.filter(
            status=Job.Status.PUBLISHED,
            is_active=True,
            is_approved=True,
            application_deadline__gte=today,
        ).select_related('company').prefetch_related('required_skills')

        recent_jobs = active_jobs_qs.order_by('-created_at')[:6]

        categories = list(
            active_jobs_qs.values('category')
            .annotate(job_count=Count('id'))
            .order_by('-job_count')[:8]
        )

        featured_companies_qs = (
            Company.objects.filter(is_verified=True)
            .annotate(
                available_job_count=Count(
                    'jobs',
                    filter=Q(
                        jobs__status=Job.Status.PUBLISHED,
                        jobs__is_active=True,
                        jobs__is_approved=True,
                        jobs__application_deadline__gte=today,
                    ),
                    distinct=True,
                )
            )
            .order_by('-available_job_count', 'name')[:6]
        )

        context = _seeker_context(request)
        return Response({
            'stats': {
                'active_jobs': active_jobs_qs.count(),
                'verified_companies': Company.objects.filter(is_verified=True).count(),
                'registered_job_seekers': User.objects.filter(role=User.Role.JOB_SEEKER, is_active=True).count(),
                'total_applications': JobApplication.objects.count(),
            },
            'recent_jobs': JobListSerializer(recent_jobs, many=True, context=context).data,
            'popular_categories': categories,
            'featured_companies': CompanySerializer(
                featured_companies_qs,
                many=True,
                context={'request': request},
            ).data,
        })


class PublicJobListView(generics.ListAPIView):
    """GET /api/jobs/ - Search, filter, sort, and paginate active published jobs."""

    permission_classes = [permissions.AllowAny]
    serializer_class = JobListSerializer

    def get_serializer_context(self):
        return _seeker_context(self.request)

    def get_queryset(self):
        today = timezone.localdate()
        include_expired = self.request.query_params.get('include_expired', 'false').lower() == 'true'

        queryset = Job.objects.filter(
            status=Job.Status.PUBLISHED,
            is_active=True,
            is_approved=True,
        ).select_related('company').prefetch_related('required_skills')

        if not include_expired:
            queryset = queryset.filter(application_deadline__gte=today)

        params = self.request.query_params
        search = params.get('search', '').strip()
        title = params.get('title', '').strip()
        company = params.get('company', '').strip()
        location = params.get('location', '').strip()
        employment_type = params.get('employment_type', '').strip()
        experience_level = params.get('experience_level', '').strip()
        category = params.get('category', '').strip()
        salary_min = params.get('salary_min', '').strip()
        salary_max = params.get('salary_max', '').strip()
        sort = params.get('sort', 'latest').strip()

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search)
                | Q(company__name__icontains=search)
                | Q(description__icontains=search)
                | Q(required_skills__name__icontains=search)
            ).distinct()
        if title:
            queryset = queryset.filter(title__icontains=title)
        if company:
            if company.isdigit():
                queryset = queryset.filter(company_id=int(company))
            else:
                queryset = queryset.filter(company__name__icontains=company)
        if location:
            queryset = queryset.filter(location__icontains=location)
        if employment_type:
            queryset = queryset.filter(employment_type=employment_type)
        if experience_level:
            queryset = queryset.filter(experience_level=experience_level)
        if category:
            queryset = queryset.filter(category__icontains=category)
        if salary_min.isdigit():
            queryset = queryset.filter(
                Q(salary_max__gte=int(salary_min)) | Q(salary_min__gte=int(salary_min))
            )
        if salary_max.isdigit():
            queryset = queryset.filter(
                Q(salary_min__lte=int(salary_max)) | Q(salary_max__lte=int(salary_max))
            )

        sort_mapping = {
            'latest': '-created_at',
            'oldest': 'created_at',
            'salary_high': '-salary_max',
            'salary_low': 'salary_min',
        }
        return queryset.order_by(sort_mapping.get(sort, '-created_at'))


class PublicJobDetailView(generics.RetrieveAPIView):
    """GET /api/jobs/{id}/ - Retrieve full details of an active published job."""

    permission_classes = [permissions.AllowAny]
    serializer_class = JobDetailSerializer

    def get_serializer_context(self):
        return _seeker_context(self.request)

    def get_queryset(self):
        return Job.objects.filter(
            status=Job.Status.PUBLISHED,
            is_active=True,
            is_approved=True,
        ).select_related('company').prefetch_related('required_skills')


class ApplyJobView(APIView):
    """POST /api/jobs/{id}/apply/ - Job seeker applies for an active job posting."""

    permission_classes = [IsJobSeeker]

    def post(self, request, pk):
        job = get_object_or_404(Job.objects.select_related('company', 'recruiter__user'), pk=pk)
        profile = request.user.job_seeker_profile

        if not job.is_active or not job.is_approved or job.status != Job.Status.PUBLISHED:
            return Response(
                {'detail': 'This job posting is no longer accepting applications.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if job.application_deadline < timezone.localdate():
            return Response(
                {'detail': 'The application deadline for this job has passed.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        resume = getattr(profile, 'resume', None)
        if not resume:
            return Response(
                {'detail': 'Please upload your resume in PDF format before applying for a job.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if JobApplication.objects.filter(job=job, job_seeker=profile).exists():
            return Response(
                {'detail': 'You have already applied for this job.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = JobApplySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            application = JobApplication.objects.create(
                job=job,
                job_seeker=profile,
                resume=resume,
                resume_original_filename=resume.original_filename,
                cover_letter=serializer.validated_data.get('cover_letter', ''),
                status=JobApplication.Status.APPLIED,
            )
            Notification.objects.create(
                recipient=job.recruiter.user,
                title='New Job Application Received',
                message=f'{request.user.full_name} applied for "{job.title}".',
                notification_type=Notification.Type.APPLICATION_STATUS,
                related_url='/recruiter/applicants',
            )

        return Response(
            {
                'message': 'Application submitted successfully.',
                'application_id': application.id,
                'status': application.status,
                'applied_at': application.applied_at,
            },
            status=status.HTTP_201_CREATED,
        )


class SaveJobView(APIView):
    """POST / DELETE /api/jobs/{id}/save/ - Save or unsave a job posting."""

    permission_classes = [IsJobSeeker]

    def post(self, request, pk):
        job = get_object_or_404(
            Job,
            pk=pk,
            status=Job.Status.PUBLISHED,
            is_active=True,
            is_approved=True,
        )
        profile = request.user.job_seeker_profile
        saved_obj, created = SavedJob.objects.get_or_create(job_seeker=profile, job=job)
        if not created and request.data.get('toggle') is True:
            saved_obj.delete()
            return Response({'saved': False, 'message': 'Job removed from saved jobs.'})
        return Response(
            {'saved': True, 'message': 'Job saved successfully.'},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )

    def delete(self, request, pk):
        job = get_object_or_404(Job, pk=pk)
        profile = request.user.job_seeker_profile
        SavedJob.objects.filter(job_seeker=profile, job=job).delete()
        return Response({'saved': False, 'message': 'Job removed from saved jobs.'})


class ReportJobView(APIView):
    """POST /api/jobs/{id}/report/ - Report a suspicious or inappropriate job posting."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        job = get_object_or_404(Job, pk=pk)
        serializer = JobReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        report = serializer.save(job=job, reported_by=request.user)
        return Response(
            {
                'message': 'Job report submitted for administrator review.',
                'report': JobReportSerializer(report).data,
            },
            status=status.HTTP_201_CREATED,
        )
