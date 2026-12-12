from django.db import models


class ResumeAnalysis(models.Model):
    """Stores transparent skill-matching analysis results between a resume and a job."""

    job_seeker = models.ForeignKey(
        'job_seekers.JobSeekerProfile',
        on_delete=models.CASCADE,
        related_name='resume_analyses',
    )
    job = models.ForeignKey(
        'jobs.Job',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='resume_analyses',
    )
    resume_filename = models.CharField(max_length=255)
    extracted_skills = models.JSONField(default=list)
    extracted_education = models.JSONField(default=list)
    extracted_experience = models.JSONField(default=list)
    matching_skills = models.JSONField(default=list)
    missing_skills = models.JSONField(default=list)
    match_score = models.FloatField(default=0.0)
    suggestions = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = 'Resume analyses'
        ordering = ['-created_at']

    def __str__(self):
        job_title = self.job.title if self.job else 'Custom Description'
        return f'Analysis ({self.match_score}%) for {job_title}'
