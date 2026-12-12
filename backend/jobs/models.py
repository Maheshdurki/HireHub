from django.conf import settings
from django.db import models
from django.utils.text import slugify


class Skill(models.Model):
    """Normalized technical skill tag shared across jobs and job seeker profiles."""

    name = models.CharField(max_length=80, unique=True, db_index=True)
    slug = models.SlugField(max_length=90, unique=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)[:90]
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Job(models.Model):
    """Job vacancy posted by a recruiter on behalf of a company."""

    class EmploymentType(models.TextChoices):
        FULL_TIME = 'FULL_TIME', 'Full-time'
        PART_TIME = 'PART_TIME', 'Part-time'
        INTERNSHIP = 'INTERNSHIP', 'Internship'
        CONTRACT = 'CONTRACT', 'Contract'
        REMOTE = 'REMOTE', 'Remote'

    class ExperienceLevel(models.TextChoices):
        ENTRY = 'ENTRY', 'Entry Level (0-2 yrs)'
        MID = 'MID', 'Mid Level (2-5 yrs)'
        SENIOR = 'SENIOR', 'Senior Level (5+ yrs)'
        LEAD = 'LEAD', 'Lead / Principal'

    class Status(models.TextChoices):
        DRAFT = 'DRAFT', 'Draft'
        PUBLISHED = 'PUBLISHED', 'Published'
        CLOSED = 'CLOSED', 'Closed'

    recruiter = models.ForeignKey(
        'recruiters.RecruiterProfile',
        on_delete=models.CASCADE,
        related_name='jobs',
    )
    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='jobs',
    )
    title = models.CharField(max_length=200, db_index=True)
    description = models.TextField()
    responsibilities = models.TextField()
    qualifications = models.TextField()
    location = models.CharField(max_length=150, db_index=True)
    salary_min = models.PositiveIntegerField(null=True, blank=True)
    salary_max = models.PositiveIntegerField(null=True, blank=True)
    employment_type = models.CharField(
        max_length=20,
        choices=EmploymentType.choices,
        default=EmploymentType.FULL_TIME,
        db_index=True,
    )
    experience_level = models.CharField(
        max_length=20,
        choices=ExperienceLevel.choices,
        default=ExperienceLevel.MID,
        db_index=True,
    )
    experience_years_min = models.PositiveSmallIntegerField(default=0)
    required_skills = models.ManyToManyField(
        Skill,
        related_name='jobs',
        blank=True,
    )
    category = models.CharField(max_length=100, default='Software Engineering', db_index=True)
    vacancies = models.PositiveSmallIntegerField(default=1)
    application_deadline = models.DateField(db_index=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PUBLISHED,
        db_index=True,
    )
    is_approved = models.BooleanField(default=True, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', 'is_active', 'is_approved']),
            models.Index(fields=['employment_type', 'experience_level']),
            models.Index(fields=['location', 'created_at']),
        ]

    def __str__(self):
        return f'{self.title} at {self.company.name}'


class SavedJob(models.Model):
    """Bookmark linking a job seeker to a saved job posting."""

    job_seeker = models.ForeignKey(
        'job_seekers.JobSeekerProfile',
        on_delete=models.CASCADE,
        related_name='saved_jobs',
    )
    job = models.ForeignKey(
        Job,
        on_delete=models.CASCADE,
        related_name='saved_by',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['job_seeker', 'job'],
                name='unique_saved_job_per_seeker',
            )
        ]

    def __str__(self):
        return f'{self.job_seeker.user.email} saved {self.job.title}'


class JobReport(models.Model):
    """User-submitted report on a suspicious or inappropriate job posting."""

    class ReportStatus(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        REVIEWED = 'REVIEWED', 'Reviewed'
        RESOLVED = 'RESOLVED', 'Resolved'
        DISMISSED = 'DISMISSED', 'Dismissed'

    job = models.ForeignKey(
        Job,
        on_delete=models.CASCADE,
        related_name='reports',
    )
    reported_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='job_reports',
    )
    reason = models.CharField(max_length=200)
    details = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=ReportStatus.choices,
        default=ReportStatus.PENDING,
        db_index=True,
    )
    admin_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Report on {self.job.title} ({self.status})'
