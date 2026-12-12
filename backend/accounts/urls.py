from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ChangePasswordView,
    CurrentUserView,
    ForgotPasswordView,
    JobSeekerRegisterView,
    LoginView,
    LogoutView,
    RecruiterRegisterView,
    ResetPasswordView,
)

urlpatterns = [
    path('register/job-seeker/', JobSeekerRegisterView.as_view(), name='register-job-seeker'),
    path('register/recruiter/', RecruiterRegisterView.as_view(), name='register-recruiter'),
    path('login/', LoginView.as_view(), name='login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('me/', CurrentUserView.as_view(), name='current-user'),
    path('forgot-password/', ForgotPasswordView.as_view(), name='forgot-password'),
    path('reset-password/', ResetPasswordView.as_view(), name='reset-password'),
    path('change-password/', ChangePasswordView.as_view(), name='change-password'),
]
