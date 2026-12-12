from django.urls import path

from .views import PublicCompanyDetailView, PublicCompanyListView

urlpatterns = [
    path('', PublicCompanyListView.as_view(), name='public-company-list'),
    path('<int:pk>/', PublicCompanyDetailView.as_view(), name='public-company-detail'),
]
