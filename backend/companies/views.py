from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import generics, permissions
from rest_framework.response import Response

from jobs.serializers import JobListSerializer
from .models import Company
from .serializers import CompanySerializer


class PublicCompanyListView(generics.ListAPIView):
    """GET /api/companies/ - Public listing of verified companies with open job counts."""

    permission_classes = [permissions.AllowAny]
    serializer_class = CompanySerializer

    def get_queryset(self):
        today = timezone.localdate()
        queryset = (
            Company.objects.filter(is_verified=True)
            .annotate(
                available_job_count=Count(
                    'jobs',
                    filter=Q(
                        jobs__status='PUBLISHED',
                        jobs__is_active=True,
                        jobs__is_approved=True,
                        jobs__application_deadline__gte=today,
                    ),
                    distinct=True,
                )
            )
            .order_by('-available_job_count', 'name')
        )

        search = self.request.query_params.get('search', '').strip()
        industry = self.request.query_params.get('industry', '').strip()
        location = self.request.query_params.get('location', '').strip()

        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(industry__icontains=search)
                | Q(description__icontains=search)
            )
        if industry:
            queryset = queryset.filter(industry__icontains=industry)
        if location:
            queryset = queryset.filter(location__icontains=location)

        return queryset


class PublicCompanyDetailView(generics.RetrieveAPIView):
    """GET /api/companies/{id}/ - Public company details with its active job postings."""

    permission_classes = [permissions.AllowAny]
    serializer_class = CompanySerializer

    def get_queryset(self):
        today = timezone.localdate()
        return Company.objects.annotate(
            available_job_count=Count(
                'jobs',
                filter=Q(
                    jobs__status='PUBLISHED',
                    jobs__is_active=True,
                    jobs__is_approved=True,
                    jobs__application_deadline__gte=today,
                ),
                distinct=True,
            )
        )

    def retrieve(self, request, *args, **kwargs):
        company = self.get_object()
        serializer = self.get_serializer(company)
        today = timezone.localdate()
        open_jobs = company.jobs.filter(
            status='PUBLISHED',
            is_active=True,
            is_approved=True,
            application_deadline__gte=today,
        ).select_related('company').prefetch_related('required_skills')
        jobs_data = JobListSerializer(open_jobs, many=True, context={'request': request}).data
        data = dict(serializer.data)
        data['jobs'] = jobs_data
        return Response(data)
