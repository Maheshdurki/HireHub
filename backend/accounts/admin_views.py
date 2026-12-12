from django.db import transaction
from django.db.models import Count, Q
from django.db.models.functions import TruncMonth
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import IsAdminRole
from applications.models import JobApplication
from companies.models import Company
from jobs.models import Job, JobReport
from notifications.models import Notification
from recruiters.models import RecruiterProfile
from .admin_serializers import (
    AdminApplicationSerializer,
    AdminCompanySerializer,
    AdminJobReportSerializer,
    AdminJobSerializer,
    AdminRecruiterSerializer,
    AdminUserSerializer,
)


class AdminDashboardView(APIView):
    """GET /api/admin/dashboard/ - Live platform metrics and analytics for administrators."""

    permission_classes = [IsAdminRole]

    def get(self, request):
        today = timezone.localdate()
        total_applications = JobApplication.objects.count()
        selected_candidates = JobApplication.objects.filter(status=JobApplication.Status.SELECTED).count()

        monthly_jobs_raw = (
            Job.objects.annotate(month=TruncMonth('created_at'))
            .values('month')
            .annotate(count=Count('id'))
            .order_by('month')
        )
        monthly_jobs = [
            {'month': item['month'].strftime('%Y-%m'), 'count': item['count']}
            for item in monthly_jobs_raw
            if item['month'] is not None
        ][-6:]

        monthly_apps_raw = (
            JobApplication.objects.annotate(month=TruncMonth('applied_at'))
            .values('month')
            .annotate(count=Count('id'))
            .order_by('month')
        )
        monthly_applications = [
            {'month': item['month'].strftime('%Y-%m'), 'count': item['count']}
            for item in monthly_apps_raw
            if item['month'] is not None
        ][-6:]

        company_job_postings = list(
            Company.objects.annotate(job_count=Count('jobs'))
            .filter(job_count__gt=0)
            .values('id', 'name', 'job_count', 'is_verified')
            .order_by('-job_count')[:8]
        )

        status_counts_raw = dict(
            JobApplication.objects.values_list('status').annotate(count=Count('id'))
        )
        application_status_distribution = [
            {
                'status': choice_value,
                'label': choice_label,
                'count': status_counts_raw.get(choice_value, 0),
            }
            for choice_value, choice_label in JobApplication.Status.choices
        ]

        selection_rate = round((selected_candidates / total_applications) * 100, 1) if total_applications > 0 else 0.0

        return Response({
            'metrics': {
                'total_job_seekers': User.objects.filter(role=User.Role.JOB_SEEKER).count(),
                'total_recruiters': User.objects.filter(role=User.Role.RECRUITER).count(),
                'total_companies': Company.objects.count(),
                'verified_companies': Company.objects.filter(is_verified=True).count(),
                'total_jobs': Job.objects.count(),
                'active_jobs': Job.objects.filter(
                    status=Job.Status.PUBLISHED,
                    is_active=True,
                    is_approved=True,
                    application_deadline__gte=today,
                ).count(),
                'total_applications': total_applications,
                'selected_candidates': selected_candidates,
                'pending_reports': JobReport.objects.filter(status=JobReport.ReportStatus.PENDING).count(),
            },
            'analytics': {
                'monthly_jobs': monthly_jobs,
                'monthly_applications': monthly_applications,
                'company_job_postings': company_job_postings,
                'application_status_distribution': application_status_distribution,
                'selection_statistics': {
                    'total_applications': total_applications,
                    'selected_candidates': selected_candidates,
                    'selection_rate_percent': selection_rate,
                },
            },
        })


class AdminUserListView(generics.ListAPIView):
    """GET /api/admin/users/ - Search and filter all platform user accounts."""

    permission_classes = [IsAdminRole]
    serializer_class = AdminUserSerializer

    def get_queryset(self):
        queryset = User.objects.all().order_by('-created_at')
        search = self.request.query_params.get('search', '').strip()
        role = self.request.query_params.get('role', '').strip()
        is_active = self.request.query_params.get('is_active', '').strip().lower()

        if search:
            queryset = queryset.filter(Q(full_name__icontains=search) | Q(email__icontains=search))
        if role:
            queryset = queryset.filter(role=role)
        if is_active in ('true', 'false'):
            queryset = queryset.filter(is_active=(is_active == 'true'))
        return queryset


class AdminUserDetailView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/admin/users/{id}/ - View user profile or activate/deactivate account."""

    permission_classes = [IsAdminRole]
    serializer_class = AdminUserSerializer
    queryset = User.objects.all()

    def patch(self, request, *args, **kwargs):
        user = self.get_object()
        if 'is_active' in request.data and user.id == request.user.id and not request.data['is_active']:
            return Response(
                {'detail': 'You cannot deactivate your own administrator account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().patch(request, *args, **kwargs)


class AdminRecruiterListView(generics.ListAPIView):
    """GET /api/admin/recruiters/ - List recruiter accounts for approval/moderation."""

    permission_classes = [IsAdminRole]
    serializer_class = AdminRecruiterSerializer

    def get_queryset(self):
        queryset = (
            RecruiterProfile.objects.select_related('user', 'company')
            .annotate(total_jobs=Count('jobs', distinct=True))
            .order_by('-created_at')
        )
        approval_status = self.request.query_params.get('approval_status', '').strip()
        search = self.request.query_params.get('search', '').strip()
        if approval_status:
            queryset = queryset.filter(approval_status=approval_status)
        if search:
            queryset = queryset.filter(
                Q(user__full_name__icontains=search)
                | Q(user__email__icontains=search)
                | Q(company__name__icontains=search)
            )
        return queryset


class AdminRecruiterModerateView(APIView):
    """PATCH /api/admin/recruiters/{id}/ - Approve or reject a recruiter account."""

    permission_classes = [IsAdminRole]

    def patch(self, request, pk):
        recruiter = get_object_or_404(RecruiterProfile.objects.select_related('user', 'company'), pk=pk)
        approval_status = request.data.get('approval_status')
        if approval_status not in RecruiterProfile.ApprovalStatus.values:
            return Response(
                {'approval_status': ['Invalid approval status.']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            recruiter.approval_status = approval_status
            recruiter.save(update_fields=['approval_status', 'updated_at'])

            if approval_status == RecruiterProfile.ApprovalStatus.REJECTED and request.data.get('deactivate_user'):
                recruiter.user.is_active = False
                recruiter.user.save(update_fields=['is_active', 'updated_at'])

            Notification.objects.create(
                recipient=recruiter.user,
                title='Recruiter Account Status Updated',
                message=f'Your recruiter account status is now {recruiter.get_approval_status_display()}.',
                notification_type=Notification.Type.ANNOUNCEMENT,
                related_url='/recruiter/dashboard',
            )

        return Response({
            'message': 'Recruiter status updated.',
            'recruiter': AdminRecruiterSerializer(recruiter).data,
        })


class AdminCompanyListView(generics.ListAPIView):
    """GET /api/admin/companies/ - List all companies for verification and management."""

    permission_classes = [IsAdminRole]
    serializer_class = AdminCompanySerializer

    def get_queryset(self):
        queryset = Company.objects.annotate(total_jobs=Count('jobs', distinct=True)).order_by('-created_at')
        verification_status = self.request.query_params.get('verification_status', '').strip()
        search = self.request.query_params.get('search', '').strip()
        if verification_status:
            queryset = queryset.filter(verification_status=verification_status)
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(industry__icontains=search) | Q(location__icontains=search)
            )
        return queryset


class AdminCompanyDetailView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/admin/companies/{id}/ - Verify, reject, or update a company profile."""

    permission_classes = [IsAdminRole]
    serializer_class = AdminCompanySerializer
    queryset = Company.objects.annotate(total_jobs=Count('jobs', distinct=True))

    def patch(self, request, *args, **kwargs):
        company = self.get_object()
        verification_status = request.data.get('verification_status')

        serializer = self.get_serializer(company, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            updated = serializer.save()
            if verification_status == Company.VerificationStatus.VERIFIED:
                updated.is_verified = True
                updated.verification_status = Company.VerificationStatus.VERIFIED
                updated.verified_by = request.user
                updated.verified_at = timezone.now()
                updated.save(update_fields=['is_verified', 'verification_status', 'verified_by', 'verified_at', 'updated_at'])
            elif verification_status in (Company.VerificationStatus.REJECTED, Company.VerificationStatus.PENDING):
                updated.is_verified = False
                updated.verification_status = verification_status
                updated.save(update_fields=['is_verified', 'verification_status', 'updated_at'])

            if verification_status:
                for recruiter in updated.recruiters.select_related('user').all():
                    Notification.objects.create(
                        recipient=recruiter.user,
                        title=f'Company Verification: {updated.name}',
                        message=f'{updated.name} verification status updated to {updated.get_verification_status_display()}.',
                        notification_type=Notification.Type.COMPANY_VERIFICATION,
                        related_url='/recruiter/company',
                    )

        return Response(self.get_serializer(updated).data)


class AdminJobListView(generics.ListAPIView):
    """GET /api/admin/jobs/ - Search and filter all job postings."""

    permission_classes = [IsAdminRole]
    serializer_class = AdminJobSerializer

    def get_queryset(self):
        queryset = (
            Job.objects.select_related('company', 'recruiter__user')
            .annotate(total_applicants=Count('applications', distinct=True))
            .order_by('-created_at')
        )
        search = self.request.query_params.get('search', '').strip()
        job_status = self.request.query_params.get('status', '').strip()
        is_active = self.request.query_params.get('is_active', '').strip().lower()
        is_approved = self.request.query_params.get('is_approved', '').strip().lower()

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search) | Q(company__name__icontains=search) | Q(location__icontains=search)
            )
        if job_status:
            queryset = queryset.filter(status=job_status)
        if is_active in ('true', 'false'):
            queryset = queryset.filter(is_active=(is_active == 'true'))
        if is_approved in ('true', 'false'):
            queryset = queryset.filter(is_approved=(is_approved == 'true'))
        return queryset


class AdminJobDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/admin/jobs/{id}/ - Moderate, activate/deactivate, or remove a job posting."""

    permission_classes = [IsAdminRole]
    serializer_class = AdminJobSerializer
    queryset = Job.objects.select_related('company', 'recruiter__user').annotate(
        total_applicants=Count('applications', distinct=True)
    )


class AdminApplicationListView(generics.ListAPIView):
    """GET /api/admin/applications/ - Read-only monitoring of applications across the platform."""

    permission_classes = [IsAdminRole]
    serializer_class = AdminApplicationSerializer

    def get_queryset(self):
        queryset = (
            JobApplication.objects.select_related('job', 'job__company', 'job_seeker__user')
            .order_by('-applied_at')
        )
        company_id = self.request.query_params.get('company_id', '').strip()
        job_id = self.request.query_params.get('job_id', '').strip()
        app_status = self.request.query_params.get('status', '').strip()
        search = self.request.query_params.get('search', '').strip()

        if company_id.isdigit():
            queryset = queryset.filter(job__company_id=int(company_id))
        if job_id.isdigit():
            queryset = queryset.filter(job_id=int(job_id))
        if app_status:
            queryset = queryset.filter(status=app_status)
        if search:
            queryset = queryset.filter(
                Q(job__title__icontains=search)
                | Q(job__company__name__icontains=search)
                | Q(job_seeker__user__full_name__icontains=search)
            )
        return queryset


class AdminReportListView(generics.ListAPIView):
    """GET /api/admin/reports/ - View reported job postings."""

    permission_classes = [IsAdminRole]
    serializer_class = AdminJobReportSerializer

    def get_queryset(self):
        queryset = JobReport.objects.select_related('job', 'job__company', 'reported_by').order_by('-created_at')
        report_status = self.request.query_params.get('status', '').strip()
        if report_status:
            queryset = queryset.filter(status=report_status)
        return queryset


class AdminReportDetailView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/admin/reports/{id}/ - Resolve or dismiss a reported job posting."""

    permission_classes = [IsAdminRole]
    serializer_class = AdminJobReportSerializer
    queryset = JobReport.objects.select_related('job', 'job__company', 'reported_by')

    def patch(self, request, *args, **kwargs):
        report = self.get_object()
        serializer = self.get_serializer(report, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        with transaction.atomic():
            updated = serializer.save()
            if request.data.get('deactivate_job') is True:
                updated.job.is_active = False
                updated.job.is_approved = False
                updated.job.save(update_fields=['is_active', 'is_approved', 'updated_at'])
        return Response(self.get_serializer(updated).data)
