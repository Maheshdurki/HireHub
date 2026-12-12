from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from companies.models import Company
from job_seekers.models import JobSeekerProfile
from recruiters.models import RecruiterProfile
from .models import User


class UserSerializer(serializers.ModelSerializer):
    """Safe public/authenticated representation of a User without sensitive fields."""

    class Meta:
        model = User
        fields = ['id', 'email', 'full_name', 'role', 'is_active', 'created_at', 'updated_at']
        read_only_fields = ['id', 'role', 'is_active', 'created_at', 'updated_at']


class JobSeekerRegisterSerializer(serializers.Serializer):
    """Validates and creates a Job Seeker account with an initial profile."""

    email = serializers.EmailField()
    full_name = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, required=False)
    current_location = serializers.CharField(max_length=150, required=False, allow_blank=True)
    headline = serializers.CharField(max_length=200, required=False, allow_blank=True)

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return normalized

    def validate(self, attrs):
        validate_password(attrs['password'])
        confirm = attrs.get('confirm_password')
        if confirm is not None and attrs['password'] != confirm:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
        return attrs

    def create(self, validated_data):
        with transaction.atomic():
            user = User.objects.create_user(
                email=validated_data['email'],
                password=validated_data['password'],
                full_name=validated_data['full_name'].strip(),
                role=User.Role.JOB_SEEKER,
            )
            JobSeekerProfile.objects.create(
                user=user,
                current_location=validated_data.get('current_location', '').strip(),
                headline=validated_data.get('headline', '').strip(),
            )
        return user


class RecruiterRegisterSerializer(serializers.Serializer):
    """Validates and creates a Recruiter account with an optional initial company."""

    email = serializers.EmailField()
    full_name = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, required=False)
    designation = serializers.CharField(max_length=120, required=False, allow_blank=True)
    phone_number = serializers.CharField(max_length=20, required=False, allow_blank=True)
    company_name = serializers.CharField(max_length=200, required=False, allow_blank=True)
    industry = serializers.CharField(max_length=120, required=False, allow_blank=True)
    location = serializers.CharField(max_length=150, required=False, allow_blank=True)

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return normalized

    def validate(self, attrs):
        validate_password(attrs['password'])
        confirm = attrs.get('confirm_password')
        if confirm is not None and attrs['password'] != confirm:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
        return attrs

    def create(self, validated_data):
        with transaction.atomic():
            user = User.objects.create_user(
                email=validated_data['email'],
                password=validated_data['password'],
                full_name=validated_data['full_name'].strip(),
                role=User.Role.RECRUITER,
            )
            company = None
            company_name = validated_data.get('company_name', '').strip()
            if company_name:
                company, _ = Company.objects.get_or_create(
                    name=company_name,
                    defaults={
                        'industry': validated_data.get('industry', '').strip() or 'Technology',
                        'location': validated_data.get('location', '').strip() or 'Remote',
                        'description': f'{company_name} company profile on HireHub.',
                        'contact_email': user.email,
                    },
                )
            RecruiterProfile.objects.create(
                user=user,
                company=company,
                designation=validated_data.get('designation', '').strip(),
                phone_number=validated_data.get('phone_number', '').strip(),
                approval_status=RecruiterProfile.ApprovalStatus.APPROVED,
            )
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Extends SimpleJWT login response with serialized user information."""

    username_field = 'email'

    def validate(self, attrs):
        attrs['email'] = attrs.get('email', '').strip().lower()
        data = super().validate(attrs)
        if not self.user.is_active:
            raise serializers.ValidationError('This account has been deactivated.')
        data['user'] = UserSerializer(self.user).data
        return data


class ForgotPasswordSerializer(serializers.Serializer):
    """Validates email for password reset requests."""

    email = serializers.EmailField()


class ResetPasswordSerializer(serializers.Serializer):
    """Validates password reset token and new password."""

    token = serializers.CharField(max_length=128)
    new_password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, required=False)

    def validate(self, attrs):
        validate_password(attrs['new_password'])
        confirm = attrs.get('confirm_password')
        if confirm is not None and attrs['new_password'] != confirm:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    """Validates password change for an already logged-in user."""

    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_new_password(self, value):
        validate_password(value)
        return value
