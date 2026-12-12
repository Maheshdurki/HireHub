from django.contrib import admin

from .models import Job, JobReport, SavedJob, Skill


@admin.register(Skill)
class SkillAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug')
    search_fields = ('name',)


@admin.register(Job)
class JobAdmin(admin.ModelAdmin):
    list_display = ('title', 'company', 'location', 'employment_type', 'status', 'is_active', 'is_approved', 'application_deadline')
    list_filter = ('status', 'employment_type', 'experience_level', 'is_active', 'is_approved')
    search_fields = ('title', 'company__name', 'location')


@admin.register(SavedJob)
class SavedJobAdmin(admin.ModelAdmin):
    list_display = ('job_seeker', 'job', 'created_at')


@admin.register(JobReport)
class JobReportAdmin(admin.ModelAdmin):
    list_display = ('job', 'reported_by', 'reason', 'status', 'created_at')
    list_filter = ('status',)
