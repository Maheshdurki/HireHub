from django.contrib import admin

from .models import ResumeAnalysis


@admin.register(ResumeAnalysis)
class ResumeAnalysisAdmin(admin.ModelAdmin):
    list_display = ('job_seeker', 'job', 'resume_filename', 'match_score', 'created_at')
    list_filter = ('created_at',)
