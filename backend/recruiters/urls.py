from django.urls import path

from .views import (
    RecruiterApplicantDetailView,
    RecruiterApplicantListView,
    RecruiterApplicantResumeDownloadView,
    RecruiterApplicationStatusUpdateView,
    RecruiterCompanyView,
    RecruiterDashboardView,
    RecruiterInterviewDetailView,
    RecruiterInterviewListCreateView,
    RecruiterJobDetailView,
    RecruiterJobListCreateView,
    RecruiterProfileView,
)

urlpatterns = [
    path('dashboard/', RecruiterDashboardView.as_view(), name='recruiter-dashboard'),
    path('profile/', RecruiterProfileView.as_view(), name='recruiter-profile'),
    path('company/', RecruiterCompanyView.as_view(), name='recruiter-company'),
    path('jobs/', RecruiterJobListCreateView.as_view(), name='recruiter-job-list-create'),
    path('jobs/<int:pk>/', RecruiterJobDetailView.as_view(), name='recruiter-job-detail'),
    path('applicants/', RecruiterApplicantListView.as_view(), name='recruiter-applicant-list'),
    path('applicants/<int:pk>/', RecruiterApplicantDetailView.as_view(), name='recruiter-applicant-detail'),
    path('applicants/<int:pk>/resume/', RecruiterApplicantResumeDownloadView.as_view(), name='recruiter-applicant-resume'),
    path('applications/<int:pk>/status/', RecruiterApplicationStatusUpdateView.as_view(), name='recruiter-application-status'),
    path('interviews/', RecruiterInterviewListCreateView.as_view(), name='recruiter-interview-list-create'),
    path('interviews/<int:pk>/', RecruiterInterviewDetailView.as_view(), name='recruiter-interview-detail'),
]
