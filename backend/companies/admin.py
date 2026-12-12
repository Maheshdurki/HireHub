from django.contrib import admin

from .models import Company


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ('name', 'industry', 'location', 'is_verified', 'verification_status', 'created_at')
    list_filter = ('is_verified', 'verification_status', 'industry')
    search_fields = ('name', 'location', 'industry')
