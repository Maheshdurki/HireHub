from io import BytesIO

from django.db import transaction
from django.db.models import Count, Q
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsApprovedRecruiter, IsRecruiter
from applications.models import JobApplication
from companies.models import Company
from interviews.models import Interview
from interviews.serializers import InterviewSerializer
from jobs.models import Job
from notifications.models import Notification
from .models import RecruiterProfile
from .serializers import (
    ApplicationStatusUpdateSerializer,
    RecruiterApplicantSerializer,
    RecruiterCompanySerializer,
    RecruiterInterviewCreateSerializer,
    RecruiterJobSerializer,
    RecruiterProfileSerializer,
)


class RecruiterDashboardView(APIView):
    """GET /api/recruiters/dashboard/ - Live recruitment metrics for recruiter."""

    permission_classes = [IsRecruiter]

    def get(self, request):
        profile, _ = RecruiterProfile.objects.get_or_create(user=request.user)
        jobs_qs = (
            Job.objects.filter(recruiter=profile)
            .select_related('company')
            .prefetch_related('required_skills')
            .annotate(total_applicants=Count('applications', distinct=True))
            .order_by('-created_at')
        )
        apps_qs = (
            JobApplication.objects.filter(job__recruiter=profile)
            .select_related('job', 'job__company', 'job_seeker__user', 'resume')
            .prefetch_related('job_seeker__skills')
            .order_by('-applied_at')
        )
        interviews_qs = Interview.objects.filter(scheduled_by=profile)

        return Response({
            'metrics': {
                'active_jobs': jobs_qs.filter(
                    status=Job.Status.PUBLISHED,
                    is_active=True,
                    is_approved=True,
                ).count(),
                'total_jobs': jobs_qs.count(),
                'total_applicants': apps_qs.count(),
                'shortlisted_candidates': apps_qs.filter(
                    status__in=[
                        JobApplication.Status.SHORTLISTED,
                        JobApplication.Status.INTERVIEW_SCHEDULED,
                    ]
                ).count(),
                'interviews_scheduled': interviews_qs.filter(
                    status__in=[Interview.Status.SCHEDULED, Interview.Status.RESCHEDULED]
                ).count(),
            },
            'company': RecruiterCompanySerializer(profile.company, context={'request': request}).data
            if profile.company
            else None,
            'recent_applications': RecruiterApplicantSerializer(
                apps_qs[:5],
                many=True,
                context={'request': request},
            ).data,
            'recent_jobs': RecruiterJobSerializer(jobs_qs[:5], many=True).data,
        })


class RecruiterProfileView(generics.RetrieveUpdateAPIView):
    """GET/PUT/PATCH /api/recruiters/profile/ - View or update recruiter profile."""

    permission_classes = [IsRecruiter]
    serializer_class = RecruiterProfileSerializer

    def get_object(self):
        profile, _ = RecruiterProfile.objects.select_related('company', 'user').get_or_create(
            user=self.request.user
        )
        return profile


class RecruiterCompanyView(APIView):
    """GET/POST/PUT/PATCH /api/recruiters/company/ - Create or update recruiter's company."""

    permission_classes = [IsRecruiter]
    parser_classes = [JSONParser, MultiPartParser, FormParser]

    def get(self, request):
        profile, _ = RecruiterProfile.objects.select_related('company').get_or_create(user=request.user)
        if not profile.company:
            return Response({'company': None})
        return Response({'company': RecruiterCompanySerializer(profile.company, context={'request': request}).data})

    def post(self, request):
        profile, _ = RecruiterProfile.objects.select_related('company').get_or_create(user=request.user)
        if profile.company:
            serializer = RecruiterCompanySerializer(
                profile.company,
                data=request.data,
                partial=True,
                context={'request': request},
            )
            serializer.is_valid(raise_exception=True)
            company = serializer.save()
            return Response(
                {'message': 'Company profile updated.', 'company': RecruiterCompanySerializer(company, context={'request': request}).data}
            )

        serializer = RecruiterCompanySerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            company = serializer.save()
            profile.company = company
            profile.save(update_fields=['company', 'updated_at'])
        return Response(
            {'message': 'Company profile created.', 'company': RecruiterCompanySerializer(company, context={'request': request}).data},
            status=status.HTTP_201_CREATED,
        )

    def put(self, request):
        return self._update(request, partial=False)

    def patch(self, request):
        return self._update(request, partial=True)

    def _update(self, request, partial):
        profile, _ = RecruiterProfile.objects.select_related('company').get_or_create(user=request.user)
        if not profile.company:
            return self.post(request)
        serializer = RecruiterCompanySerializer(
            profile.company,
            data=request.data,
            partial=partial,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        company = serializer.save()
        return Response(
            {'message': 'Company profile updated.', 'company': RecruiterCompanySerializer(company, context={'request': request}).data}
        )


class RecruiterJobListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/recruiters/jobs/ - List recruiter jobs or create a new job posting."""

    permission_classes = [IsApprovedRecruiter]
    serializer_class = RecruiterJobSerializer

    def get_queryset(self):
        profile = self.request.user.recruiter_profile
        queryset = (
            Job.objects.filter(recruiter=profile)
            .select_related('company')
            .prefetch_related('required_skills')
            .annotate(total_applicants=Count('applications', distinct=True))
            .order_by('-created_at')
        )
        status_filter = self.request.query_params.get('status', '').strip()
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        return queryset

    def create(self, request, *args, **kwargs):
        profile = request.user.recruiter_profile
        if not profile.company:
            return Response(
                {'detail': 'Please create your company profile before posting a job.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        job = serializer.save(recruiter=profile, company=profile.company)
        return Response(self.get_serializer(job).data, status=status.HTTP_201_CREATED)


class RecruiterJobDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PUT/PATCH/DELETE /api/recruiters/jobs/{id}/ - Manage an owned job posting."""

    permission_classes = [IsApprovedRecruiter]
    serializer_class = RecruiterJobSerializer

    def get_queryset(self):
        return (
            Job.objects.filter(recruiter=self.request.user.recruiter_profile)
            .select_related('company')
            .prefetch_related('required_skills')
            .annotate(total_applicants=Count('applications', distinct=True))
        )


class RecruiterApplicantListView(generics.ListAPIView):
    """GET /api/recruiters/applicants/ - List applicants strictly for recruiter-owned jobs."""

    permission_classes = [IsRecruiter]
    serializer_class = RecruiterApplicantSerializer

    def get_queryset(self):
        profile = self.request.user.recruiter_profile
        queryset = (
            JobApplication.objects.filter(job__recruiter=profile)
            .select_related('job', 'job__company', 'job_seeker', 'job_seeker__user', 'resume')
            .prefetch_related('job_seeker__skills')
            .order_by('-applied_at')
        )
        job_id = self.request.query_params.get('job_id', '').strip()
        status_filter = self.request.query_params.get('status', '').strip()
        search = self.request.query_params.get('search', '').strip()

        if job_id.isdigit():
            queryset = queryset.filter(job_id=int(job_id))
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        if search:
            queryset = queryset.filter(
                Q(job_seeker__user__full_name__icontains=search)
                | Q(job_seeker__user__email__icontains=search)
                | Q(job__title__icontains=search)
                | Q(job_seeker__skills__name__icontains=search)
            ).distinct()
        return queryset


class RecruiterApplicantDetailView(generics.RetrieveAPIView):
    """GET /api/recruiters/applicants/{id}/ - View candidate details for an owned job application."""

    permission_classes = [IsRecruiter]
    serializer_class = RecruiterApplicantSerializer

    def get_queryset(self):
        return (
            JobApplication.objects.filter(job__recruiter=self.request.user.recruiter_profile)
            .select_related('job', 'job__company', 'job_seeker', 'job_seeker__user', 'resume')
            .prefetch_related('job_seeker__skills')
        )


class RecruiterApplicantResumeDownloadView(APIView):
    """GET /api/recruiters/applicants/{id}/resume/ - Securely download applicant PDF resume."""

    permission_classes = [IsRecruiter]

    def get(self, request, pk):
        application = get_object_or_404(
            JobApplication.objects.select_related('job', 'job_seeker', 'resume'),
            pk=pk,
            job__recruiter=request.user.recruiter_profile,
        )
        resume = application.resume or getattr(application.job_seeker, 'resume', None)
        if not resume or not resume.file or not resume.file.storage.exists(resume.file.name):
            return Response(
                {'detail': 'Candidate resume file is not available.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        with resume.file.open('rb') as file_handle:
            pdf_buffer = BytesIO(file_handle.read())
        return FileResponse(
            pdf_buffer,
            as_attachment=True,
            filename=resume.original_filename or application.resume_original_filename or 'candidate_resume.pdf',
            content_type='application/pdf',
        )


class RecruiterApplicationStatusUpdateView(APIView):
    """PATCH /api/recruiters/applications/{id}/status/ - Shortlist, reject, or update application status."""

    permission_classes = [IsApprovedRecruiter]

    def patch(self, request, pk):
        application = get_object_or_404(
            JobApplication.objects.select_related('job', 'job__company', 'job_seeker__user'),
            pk=pk,
            job__recruiter=request.user.recruiter_profile,
        )
        serializer = ApplicationStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        new_status = serializer.validated_data['status']
        notes = serializer.validated_data.get('recruiter_notes')

        with transaction.atomic():
            application.status = new_status
            if notes is not None:
                application.recruiter_notes = notes
            application.save()

            notif_type = (
                Notification.Type.SHORTLISTED
                if new_status == JobApplication.Status.SHORTLISTED
                else Notification.Type.APPLICATION_STATUS
            )
            Notification.objects.create(
                recipient=application.job_seeker.user,
                title=f'Application Update: {application.job.title}',
                message=(
                    f'Your application for "{application.job.title}" at '
                    f'{application.job.company.name} is now {application.get_status_display()}.'
                ),
                notification_type=notif_type,
                related_url='/job-seeker/applications',
            )

        return Response({
            'message': 'Application status updated successfully.',
            'application': RecruiterApplicantSerializer(application, context={'request': request}).data,
        })


class RecruiterInterviewListCreateView(generics.ListCreateAPIView):
    """GET/POST /api/recruiters/interviews/ - List or schedule candidate interviews."""

    permission_classes = [IsApprovedRecruiter]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return RecruiterInterviewCreateSerializer
        return InterviewSerializer

    def get_queryset(self):
        return (
            Interview.objects.filter(scheduled_by=self.request.user.recruiter_profile)
            .select_related(
                'application',
                'application__job',
                'application__job__company',
                'application__job_seeker__user',
            )
            .order_by('interview_date', 'interview_time')
        )

    def create(self, request, *args, **kwargs):
        serializer = RecruiterInterviewCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            interview = serializer.save(scheduled_by=request.user.recruiter_profile)
            application = interview.application
            application.status = JobApplication.Status.INTERVIEW_SCHEDULED
            application.save(update_fields=['status', 'updated_at'])

            Notification.objects.create(
                recipient=application.job_seeker.user,
                title=f'Interview Scheduled: {application.job.title}',
                message=(
                    f'An interview has been scheduled for "{application.job.title}" at '
                    f'{application.job.company.name} on {interview.interview_date} at '
                    f'{interview.interview_time.strftime("%H:%M")} ({interview.get_mode_display()}).'
                ),
                notification_type=Notification.Type.INTERVIEW_SCHEDULED,
                related_url='/job-seeker/interviews',
            )

        return Response(
            InterviewSerializer(interview).data,
            status=status.HTTP_201_CREATED,
        )


class RecruiterInterviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/recruiters/interviews/{id}/ - Update or cancel a scheduled interview."""

    permission_classes = [IsApprovedRecruiter]

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return RecruiterInterviewCreateSerializer
        return InterviewSerializer

    def get_queryset(self):
        return Interview.objects.filter(
            scheduled_by=self.request.user.recruiter_profile
        ).select_related(
            'application',
            'application__job',
            'application__job__company',
            'application__job_seeker__user',
        )

    def perform_update(self, serializer):
        with transaction.atomic():
            interview = serializer.save()
            Notification.objects.create(
                recipient=interview.application.job_seeker.user,
                title=f'Interview Updated: {interview.application.job.title}',
                message=(
                    f'Your interview for "{interview.application.job.title}" is now '
                    f'{interview.get_status_display()} for {interview.interview_date} at '
                    f'{interview.interview_time.strftime("%H:%M")}.'
                ),
                notification_type=Notification.Type.INTERVIEW_UPDATED,
                related_url='/job-seeker/interviews',
            )
