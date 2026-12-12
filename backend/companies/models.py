from django.conf import settings
from django.db import models
from django.utils.text import slugify


class Company(models.Model):
    """Company entity managed by recruiters and verified by administrators."""

    class VerificationStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        VERIFIED = 'VERIFIED', 'Verified'
        REJECTED = 'REJECTED', 'Rejected'

    class CompanySize(models.TextChoices):
        SIZE_1_10 = '1-10', '1-10 employees'
        SIZE_11_50 = '11-50', '11-50 employees'
        SIZE_51_200 = '51-200', '51-200 employees'
        SIZE_201_500 = '201-500', '201-500 employees'
        SIZE_501_1000 = '501-1000', '501-1000 employees'
        SIZE_1000_PLUS = '1000+', '1000+ employees'

    name = models.CharField(max_length=200, unique=True, db_index=True)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    logo = models.ImageField(upload_to='company_logos/', null=True, blank=True)
    website = models.URLField(blank=True)
    industry = models.CharField(max_length=120, db_index=True)
    location = models.CharField(max_length=150, db_index=True)
    description = models.TextField()
    contact_email = models.EmailField()
    company_size = models.CharField(
        max_length=20,
        choices=CompanySize.choices,
        default=CompanySize.SIZE_11_50,
    )
    is_verified = models.BooleanField(default=False, db_index=True)
    verification_status = models.CharField(
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING,
        db_index=True,
    )
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='verified_companies',
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = 'Companies'
        ordering = ['name']
        indexes = [
            models.Index(fields=['is_verified', 'industry']),
            models.Index(fields=['location']),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name)[:200] or 'company'
            slug = base_slug
            counter = 1
            while Company.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f'{base_slug}-{counter}'
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name
