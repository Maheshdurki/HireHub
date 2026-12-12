from django.urls import path

from .admin_views import (
    AdminApplicationListView,
    AdminCompanyDetailView,
    AdminCompanyListView,
    AdminDashboardView,
    AdminJobDetailView,
    AdminJobListView,
    AdminRecruiterListView,
    AdminRecruiterModerateView,
    AdminReportDetailView,
    AdminReportListView,
    AdminUserDetailView,
    AdminUserListView,
)

urlpatterns = [
    path('dashboard/', AdminDashboardView.as_view(), name='admin-dashboard'),
    path('users/', AdminUserListView.as_view(), name='admin-user-list'),
    path('users/<int:pk>/', AdminUserDetailView.as_view(), name='admin-user-detail'),
    path('recruiters/', AdminRecruiterListView.as_view(), name='admin-recruiter-list'),
    path('recruiters/<int:pk>/', AdminRecruiterModerateView.as_view(), name='admin-recruiter-moderate'),
    path('companies/', AdminCompanyListView.as_view(), name='admin-company-list'),
    path('companies/<int:pk>/', AdminCompanyDetailView.as_view(), name='admin-company-detail'),
    path('jobs/', AdminJobListView.as_view(), name='admin-job-list'),
    path('jobs/<int:pk>/', AdminJobDetailView.as_view(), name='admin-job-detail'),
    path('applications/', AdminApplicationListView.as_view(), name='admin-application-list'),
    path('reports/', AdminReportListView.as_view(), name='admin-report-list'),
    path('reports/<int:pk>/', AdminReportDetailView.as_view(), name='admin-report-detail'),
]
