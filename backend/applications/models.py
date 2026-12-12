from django.db import models


class JobApplication(models.Model):
    """Application submitted by a job seeker for a specific job posting."""

    class Status(models.TextChoices):
        APPLIED = 'APPLIED', 'Applied'
        UNDER_REVIEW = 'UNDER_REVIEW', 'Under Review'
        SHORTLISTED = 'SHORTLISTED', 'Shortlisted'
        INTERVIEW_SCHEDULED = 'INTERVIEW_SCHEDULED', 'Interview Scheduled'
        REJECTED = 'REJECTED', 'Rejected'
        SELECTED = 'SELECTED', 'Selected'

    job = models.ForeignKey(
        'jobs.Job',
        on_delete=models.CASCADE,
        related_name='applications',
    )
    job_seeker = models.ForeignKey(
        'job_seekers.JobSeekerProfile',
        on_delete=models.CASCADE,
        related_name='applications',
    )
    resume = models.ForeignKey(
        'job_seekers.Resume',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='applications',
    )
    resume_original_filename = models.CharField(max_length=255, blank=True)
    cover_letter = models.TextField(blank=True)
    status = models.CharField(
        max_length=30,
        choices=Status.choices,
        default=Status.APPLIED,
        db_index=True,
    )
    recruiter_notes = models.TextField(blank=True)
    applied_at = models.DateTimeField(auto_now_add=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-applied_at']
        constraints = [
            models.UniqueConstraint(
                fields=['job', 'job_seeker'],
                name='unique_job_application_per_seeker',
            )
        ]
        indexes = [
            models.Index(fields=['job', 'status']),
            models.Index(fields=['job_seeker', 'status']),
        ]

    def __str__(self):
        return f'{self.job_seeker.user.full_name} -> {self.job.title} ({self.status})'
