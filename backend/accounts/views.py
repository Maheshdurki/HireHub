import secrets
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import PasswordResetToken, User
from .serializers import (
    ChangePasswordSerializer,
    CustomTokenObtainPairSerializer,
    ForgotPasswordSerializer,
    JobSeekerRegisterSerializer,
    RecruiterRegisterSerializer,
    ResetPasswordSerializer,
    UserSerializer,
)


def _tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


class JobSeekerRegisterView(APIView):
    """POST /api/accounts/register/job-seeker/ - Public registration for job seekers."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = JobSeekerRegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        tokens = _tokens_for_user(user)
        return Response(
            {
                'message': 'Job seeker account registered successfully.',
                'user': UserSerializer(user).data,
                **tokens,
            },
            status=status.HTTP_201_CREATED,
        )


class RecruiterRegisterView(APIView):
    """POST /api/accounts/register/recruiter/ - Public registration for recruiters."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RecruiterRegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        tokens = _tokens_for_user(user)
        return Response(
            {
                'message': 'Recruiter account registered successfully.',
                'user': UserSerializer(user).data,
                **tokens,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    """POST /api/accounts/login/ - Authenticate email/password and return JWT tokens."""

    permission_classes = [permissions.AllowAny]
    serializer_class = CustomTokenObtainPairSerializer


class LogoutView(APIView):
    """POST /api/accounts/logout/ - Blacklist the refresh token to end the session."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response(
                {'detail': 'Refresh token is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError:
            return Response(
                {'detail': 'Invalid or already expired refresh token.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response({'message': 'Logged out successfully.'}, status=status.HTTP_200_OK)


class CurrentUserView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/accounts/me/ - Retrieve or update basic account details."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class ForgotPasswordView(APIView):
    """POST /api/accounts/forgot-password/ - Issue a single-use password reset token."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].strip().lower()

        user = User.objects.filter(email=email, is_active=True).first()
        response_payload = {
            'message': 'If an active account exists with that email, password reset instructions have been sent.'
        }

        if user:
            raw_token = secrets.token_urlsafe(32)
            PasswordResetToken.objects.create(
                user=user,
                token=raw_token,
                expires_at=timezone.now() + timedelta(hours=1),
            )
            reset_url = f'{settings.FRONTEND_URL}/reset-password?token={raw_token}'
            send_mail(
                subject='HireHub Password Reset',
                message=f'Use this link to reset your HireHub password (valid for 1 hour): {reset_url}',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )
            # In local DEBUG mode without SMTP, return debug_reset_token so local testing works end-to-end.
            if settings.DEBUG:
                response_payload['debug_reset_token'] = raw_token

        return Response(response_payload, status=status.HTTP_200_OK)


class ResetPasswordView(APIView):
    """POST /api/accounts/reset-password/ - Reset password using a valid reset token."""

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token_value = serializer.validated_data['token']
        new_password = serializer.validated_data['new_password']

        reset_obj = PasswordResetToken.objects.select_related('user').filter(
            token=token_value,
            is_used=False,
        ).first()

        if not reset_obj or reset_obj.expires_at < timezone.now():
            return Response(
                {'detail': 'Reset token is invalid or has expired.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            user = reset_obj.user
            user.set_password(new_password)
            user.save(update_fields=['password', 'updated_at'])
            reset_obj.is_used = True
            reset_obj.save(update_fields=['is_used'])

        return Response({'message': 'Password has been reset successfully.'}, status=status.HTTP_200_OK)


class ChangePasswordView(APIView):
    """POST /api/accounts/change-password/ - Change password for authenticated user."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        if not request.user.check_password(serializer.validated_data['current_password']):
            return Response(
                {'current_password': ['Current password is incorrect.']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save(update_fields=['password', 'updated_at'])
        return Response({'message': 'Password updated successfully.'}, status=status.HTTP_200_OK)
