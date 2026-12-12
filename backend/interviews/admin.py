from django.contrib import admin

from .models import Interview


@admin.register(Interview)
class InterviewAdmin(admin.ModelAdmin):
    list_display = ('application', 'interview_date', 'interview_time', 'mode', 'status')
    list_filter = ('mode', 'status', 'interview_date')
