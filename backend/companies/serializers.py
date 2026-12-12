from rest_framework import serializers

from .models import Company


class CompanySerializer(serializers.ModelSerializer):
    """Public and recruiter representation of a Company."""

    available_job_count = serializers.IntegerField(read_only=True, default=0)
    logo_url = serializers.SerializerMethodField()

    class Meta:
        model = Company
        fields = [
            'id',
            'name',
            'slug',
            'logo',
            'logo_url',
            'website',
            'industry',
            'location',
            'description',
            'contact_email',
            'company_size',
            'is_verified',
            'verification_status',
            'available_job_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'slug',
            'is_verified',
            'verification_status',
            'available_job_count',
            'created_at',
            'updated_at',
        ]

    def get_logo_url(self, obj):
        if not obj.logo:
            return None
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(obj.logo.url)
        return obj.logo.url
