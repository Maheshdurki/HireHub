from django.urls import path

from .views import (
    ApplyJobView,
    PublicHomeSummaryView,
    PublicJobDetailView,
    PublicJobListView,
    ReportJobView,
    SaveJobView,
)

urlpatterns = [
    path('home-summary/', PublicHomeSummaryView.as_view(), name='public-home-summary'),
    path('', PublicJobListView.as_view(), name='public-job-list'),
    path('<int:pk>/', PublicJobDetailView.as_view(), name='public-job-detail'),
    path('<int:pk>/apply/', ApplyJobView.as_view(), name='job-apply'),
    path('<int:pk>/save/', SaveJobView.as_view(), name='job-save'),
    path('<int:pk>/report/', ReportJobView.as_view(), name='job-report'),
]


