import os

from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsJobSeeker
from job_seekers.serializers import validate_and_extract_pdf
from jobs.models import Job
from .analyzer import analyze_resume_against_job
from .models import ResumeAnalysis
from .serializers import ResumeAnalysisSerializer


class AnalyzeResumeView(APIView):
    """POST /api/resume-analyzer/analyze/ - Analyze uploaded or existing PDF resume against a job."""

    permission_classes = [IsJobSeeker]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        profile = request.user.job_seeker_profile
        job_id = request.data.get('job_id')
        custom_description = (request.data.get('job_description') or '').strip()
        use_existing = str(request.data.get('use_existing_resume', 'false')).lower() == 'true'
        uploaded_file = request.FILES.get('file') or request.FILES.get('resume')

        job = None
        required_skills = []
        job_description_text = custom_description

        if job_id:
            job = get_object_or_404(
                Job.objects.prefetch_related('required_skills'),
                pk=job_id,
                status=Job.Status.PUBLISHED,
                is_active=True,
                is_approved=True,
            )
            required_skills = [skill.name for skill in job.required_skills.all()]
            job_description_text = f'{job.title}\n{job.description}\n{job.qualifications}'
        elif not custom_description:
            return Response(
                {'detail': 'Please select a job posting or enter a job description to compare against.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if uploaded_file:
            resume_text = validate_and_extract_pdf(uploaded_file)
            resume_filename = os.path.basename(uploaded_file.name)
        elif use_existing:
            existing_resume = getattr(profile, 'resume', None)
            if not existing_resume:
                return Response(
                    {'detail': 'No uploaded profile resume found. Please upload a PDF file.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            resume_text = existing_resume.extracted_text or ''
            resume_filename = existing_resume.original_filename
        else:
            return Response(
                {'detail': 'Please upload a PDF resume or choose your saved profile resume.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        analysis_result = analyze_resume_against_job(
            resume_text=resume_text,
            required_skills=required_skills,
            job_description_text=job_description_text,
        )

        record = ResumeAnalysis.objects.create(
            job_seeker=profile,
            job=job,
            resume_filename=resume_filename,
            extracted_skills=analysis_result['extracted_skills'],
            extracted_education=analysis_result['extracted_education'],
            extracted_experience=analysis_result['extracted_experience'],
            matching_skills=analysis_result['matching_skills'],
            missing_skills=analysis_result['missing_skills'],
            match_score=analysis_result['match_score'],
            suggestions=analysis_result['suggestions'],
        )

        return Response(
            {
                'analysis': ResumeAnalysisSerializer(record).data,
                'target_skills': analysis_result['target_skills'],
                'criteria_summary': analysis_result['criteria_summary'],
                'disclaimer': analysis_result['disclaimer'],
            },
            status=status.HTTP_201_CREATED,
        )


class ResumeAnalysisHistoryView(generics.ListAPIView):
    """GET /api/resume-analyzer/history/ - Past resume analyses for current job seeker."""

    permission_classes = [IsJobSeeker]
    serializer_class = ResumeAnalysisSerializer

    def get_queryset(self):
        return (
            ResumeAnalysis.objects.filter(job_seeker=self.request.user.job_seeker_profile)
            .select_related('job', 'job__company')
            .order_by('-created_at')
        )
