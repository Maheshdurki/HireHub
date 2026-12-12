from io import BytesIO
from django.conf import settings
from PIL import Image
from pypdf import PdfReader
from rest_framework import serializers

from jobs.utils import sync_skills_from_names
from .models import JobSeekerProfile, Resume


class ResumeSerializer(serializers.ModelSerializer):
    """Metadata representation of a private PDF resume (never exposes storage path)."""

    has_extracted_text = serializers.SerializerMethodField()

    class Meta:
        model = Resume
        fields = [
            'id',
            'original_filename',
            'file_size',
            'has_extracted_text',
            'created_at',
            'updated_at',
        ]

    def get_has_extracted_text(self, obj):
        return bool(obj.extracted_text and obj.extracted_text.strip())


def validate_and_extract_pdf(uploaded_file):
    """Validate PDF extension, size, signature, and readability; return extracted text."""
    filename = (uploaded_file.name or '').strip()
    if not filename.lower().endswith('.pdf'):
        raise serializers.ValidationError('Only PDF files (.pdf) are allowed.')

    if uploaded_file.size == 0:
        raise serializers.ValidationError('Uploaded PDF file is empty.')

    if uploaded_file.size > settings.MAX_RESUME_SIZE_BYTES:
        max_mb = settings.MAX_RESUME_SIZE_BYTES // (1024 * 1024)
        raise serializers.ValidationError(f'Resume file size must not exceed {max_mb} MB.')

    raw_bytes = uploaded_file.read()
    uploaded_file.seek(0)

    if not raw_bytes.startswith(b'%PDF-'):
        raise serializers.ValidationError('Invalid PDF file signature.')

    try:
        reader = PdfReader(BytesIO(raw_bytes))
        pages_text = [page.extract_text() or '' for page in reader.pages]
        extracted_text = '\n'.join(pages_text).strip()
    except Exception as exc:
        raise serializers.ValidationError('Unable to read PDF file. Ensure it is not corrupted or password-protected.') from exc

    return extracted_text


class JobSeekerProfileSerializer(serializers.ModelSerializer):
    """Serializer for reading and updating Job Seeker profile fields."""

    full_name = serializers.CharField(source='user.full_name', required=False, max_length=150)
    email = serializers.EmailField(source='user.email', read_only=True)
    technical_skills = serializers.ListField(
        child=serializers.CharField(max_length=80),
        required=False,
    )
    profile_picture_url = serializers.SerializerMethodField()
    resume = ResumeSerializer(read_only=True)

    class Meta:
        model = JobSeekerProfile
        fields = [
            'id',
            'full_name',
            'email',
            'phone_number',
            'profile_picture',
            'profile_picture_url',
            'current_location',
            'headline',
            'summary',
            'education',
            'work_experience',
            'experience_years',
            'technical_skills',
            'linkedin_url',
            'github_url',
            'portfolio_url',
            'resume',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'email', 'resume', 'created_at', 'updated_at']

    def get_profile_picture_url(self, obj):
        if not obj.profile_picture:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.profile_picture.url)
        return obj.profile_picture.url

    def validate_profile_picture(self, value):
        if value is None:
            return value
        if value.size > settings.MAX_IMAGE_SIZE_BYTES:
            raise serializers.ValidationError('Profile picture must not exceed 2 MB.')
        try:
            img = Image.open(value)
            img.verify()
            value.seek(0)
        except Exception as exc:
            raise serializers.ValidationError('Uploaded file must be a valid image (PNG, JPG, WEBP).') from exc
        return value

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['technical_skills'] = [skill.name for skill in instance.skills.all()]
        return data

    def update(self, instance, validated_data):
        user_data = validated_data.pop('user', None)
        technical_skills = validated_data.pop('technical_skills', None)

        if user_data and 'full_name' in user_data:
            instance.user.full_name = user_data['full_name'].strip()
            instance.user.save(update_fields=['full_name', 'updated_at'])

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if technical_skills is not None:
            skill_objs = sync_skills_from_names(technical_skills)
            instance.skills.set(skill_objs)

        return instance
