from django.contrib import admin

from .models import JobSeekerProfile, Resume


@admin.register(JobSeekerProfile)
class JobSeekerProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'current_location', 'experience_years', 'updated_at')
    search_fields = ('user__full_name', 'user__email', 'current_location')


@admin.register(Resume)
class ResumeAdmin(admin.ModelAdmin):
    list_display = ('job_seeker', 'original_filename', 'file_size', 'updated_at')
