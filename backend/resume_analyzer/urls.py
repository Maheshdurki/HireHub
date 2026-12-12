from django.urls import path

from .views import AnalyzeResumeView, ResumeAnalysisHistoryView

urlpatterns = [
    path('analyze/', AnalyzeResumeView.as_view(), name='resume-analyze'),
    path('history/', ResumeAnalysisHistoryView.as_view(), name='resume-analysis-history'),
]
