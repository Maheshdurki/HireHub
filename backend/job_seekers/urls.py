from django.urls import path

from .views import (
    JobSeekerApplicationListView,
    JobSeekerDashboardView,
    JobSeekerInterviewListView,
    JobSeekerProfileView,
    JobSeekerResumeDownloadView,
    JobSeekerResumeUploadView,
    JobSeekerResumeView,
    JobSeekerSavedJobListView,
)

urlpatterns = [
    path('dashboard/', JobSeekerDashboardView.as_view(), name='job-seeker-dashboard'),
    path('profile/', JobSeekerProfileView.as_view(), name='job-seeker-profile'),
    path('resume/', JobSeekerResumeView.as_view(), name='job-seeker-resume'),
    path('resume/upload/', JobSeekerResumeUploadView.as_view(), name='job-seeker-resume-upload'),
    path('resume/download/', JobSeekerResumeDownloadView.as_view(), name='job-seeker-resume-download'),
    path('applications/', JobSeekerApplicationListView.as_view(), name='job-seeker-applications'),
    path('saved-jobs/', JobSeekerSavedJobListView.as_view(), name='job-seeker-saved-jobs'),
    path('interviews/', JobSeekerInterviewListView.as_view(), name='job-seeker-interviews'),
]
