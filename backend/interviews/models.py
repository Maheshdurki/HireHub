from django.db import models


class Interview(models.Model):
    """Interview scheduled by a recruiter for a candidate's job application."""

    class Mode(models.TextChoices):
        ONLINE = 'ONLINE', 'Online Video Call'
        IN_PERSON = 'IN_PERSON', 'In-Person'
        PHONE = 'PHONE', 'Phone Call'

    class Status(models.TextChoices):
        SCHEDULED = 'SCHEDULED', 'Scheduled'
        RESCHEDULED = 'RESCHEDULED', 'Rescheduled'
        COMPLETED = 'COMPLETED', 'Completed'
        CANCELLED = 'CANCELLED', 'Cancelled'

    application = models.ForeignKey(
        'applications.JobApplication',
        on_delete=models.CASCADE,
        related_name='interviews',
    )
    scheduled_by = models.ForeignKey(
        'recruiters.RecruiterProfile',
        on_delete=models.CASCADE,
        related_name='scheduled_interviews',
    )
    interview_date = models.DateField(db_index=True)
    interview_time = models.TimeField()
    mode = models.CharField(
        max_length=20,
        choices=Mode.choices,
        default=Mode.ONLINE,
    )
    meeting_link_or_location = models.CharField(max_length=500)
    instructions = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.SCHEDULED,
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['interview_date', 'interview_time']
        indexes = [
            models.Index(fields=['application', 'status']),
            models.Index(fields=['interview_date', 'status']),
        ]

    def __str__(self):
        return f'Interview for {self.application} on {self.interview_date}'
