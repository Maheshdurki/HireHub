from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.db import models

private_resume_storage = FileSystemStorage(location=settings.PRIVATE_STORAGE_ROOT)


class JobSeekerProfile(models.Model):
    """Extended professional profile for Job Seeker accounts."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='job_seeker_profile',
    )
    phone_number = models.CharField(max_length=20, blank=True)
    profile_picture = models.ImageField(
        upload_to='profile_pictures/',
        null=True,
        blank=True,
    )
    current_location = models.CharField(max_length=150, blank=True, db_index=True)
    headline = models.CharField(max_length=200, blank=True)
    summary = models.TextField(blank=True)
    education = models.JSONField(default=list, blank=True)
    work_experience = models.JSONField(default=list, blank=True)
    experience_years = models.PositiveSmallIntegerField(default=0)
    skills = models.ManyToManyField(
        'jobs.Skill',
        related_name='job_seekers',
        blank=True,
    )
    linkedin_url = models.URLField(blank=True)
    github_url = models.URLField(blank=True)
    portfolio_url = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f'JobSeekerProfile: {self.user.full_name}'


class Resume(models.Model):
    """Private PDF resume uploaded by a job seeker."""

    job_seeker = models.OneToOneField(
        JobSeekerProfile,
        on_delete=models.CASCADE,
        related_name='resume',
    )
    file = models.FileField(
        storage=private_resume_storage,
        upload_to='resumes/%Y/%m/',
    )
    original_filename = models.CharField(max_length=255)
    file_size = models.PositiveIntegerField()
    extracted_text = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f'{self.original_filename} ({self.job_seeker.user.email})'
