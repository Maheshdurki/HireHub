from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from accounts.models import User
from companies.models import Company
from job_seekers.models import JobSeekerProfile
from jobs.models import Job
from jobs.utils import sync_skills_from_names
from recruiters.models import RecruiterProfile


class Command(BaseCommand):
    help = 'Seed realistic demonstration users, verified companies, and job postings in MySQL.'

    def handle(self, *args, **options):
        with transaction.atomic():
            admin_user, created = User.objects.get_or_create(
                email='admin@hirehub.local',
                defaults={
                    'full_name': 'HireHub Administrator',
                    'role': User.Role.ADMIN,
                    'is_staff': True,
                    'is_superuser': True,
                },
            )
            if created:
                admin_user.set_password('Admin@1234')
                admin_user.save()

            recruiter_user, r_created = User.objects.get_or_create(
                email='recruiter@novastack.example',
                defaults={
                    'full_name': 'Ananya Kulkarni',
                    'role': User.Role.RECRUITER,
                },
            )
            if r_created:
                recruiter_user.set_password('Recruiter@1234')
                recruiter_user.save()

            company, _ = Company.objects.get_or_create(
                name='NovaStack Technologies',
                defaults={
                    'website': 'https://novastack.example',
                    'industry': 'Cloud Software',
                    'location': 'Bengaluru',
                    'description': 'Enterprise cloud platforms and developer tooling built with Python and React.',
                    'contact_email': 'careers@novastack.example',
                    'company_size': Company.CompanySize.SIZE_51_200,
                    'is_verified': True,
                    'verification_status': Company.VerificationStatus.VERIFIED,
                    'verified_by': admin_user,
                    'verified_at': timezone.now(),
                },
            )
            recruiter_profile, _ = RecruiterProfile.objects.get_or_create(
                user=recruiter_user,
                defaults={
                    'company': company,
                    'designation': 'Lead Technical Recruiter',
                    'phone_number': '+91 9876543210',
                    'approval_status': RecruiterProfile.ApprovalStatus.APPROVED,
                },
            )

            seeker_user, s_created = User.objects.get_or_create(
                email='seeker@hirehub.local',
                defaults={
                    'full_name': 'Rohan Deshmukh',
                    'role': User.Role.JOB_SEEKER,
                },
            )
            if s_created:
                seeker_user.set_password('Seeker@1234')
                seeker_user.save()

            seeker_profile, _ = JobSeekerProfile.objects.get_or_create(
                user=seeker_user,
                defaults={
                    'current_location': 'Bengaluru',
                    'headline': 'Python & React Full-Stack Developer',
                    'summary': '2 years building REST APIs with Django and responsive interfaces with React.',
                    'experience_years': 2,
                },
            )
            seeker_profile.skills.set(sync_skills_from_names(['Python', 'Django', 'React', 'MySQL', 'REST API']))

            sample_jobs = [
                {
                    'title': 'Full Stack Django & React Engineer',
                    'description': 'Build scalable web applications and REST APIs for enterprise recruitment workflows.',
                    'responsibilities': 'Design MySQL schemas, write Django REST endpoints, and build React components.',
                    'qualifications': 'B.Tech/B.E. in Computer Science or equivalent practical experience.',
                    'location': 'Bengaluru',
                    'salary_min': 900000,
                    'salary_max': 1500000,
                    'employment_type': Job.EmploymentType.FULL_TIME,
                    'experience_level': Job.ExperienceLevel.MID,
                    'experience_years_min': 2,
                    'category': 'Software Engineering',
                    'skills': ['Python', 'Django', 'React', 'MySQL', 'REST API'],
                },
                {
                    'title': 'Backend Python Developer',
                    'description': 'Own API reliability, JWT security, and database performance.',
                    'responsibilities': 'Optimize SQL queries, maintain automated test suites, and collaborate with frontend engineers.',
                    'qualifications': 'Strong grasp of Python, Django REST Framework, and relational databases.',
                    'location': 'Hyderabad',
                    'salary_min': 800000,
                    'salary_max': 1300000,
                    'employment_type': Job.EmploymentType.FULL_TIME,
                    'experience_level': Job.ExperienceLevel.MID,
                    'experience_years_min': 2,
                    'category': 'Backend Engineering',
                    'skills': ['Python', 'Django', 'Django REST Framework', 'MySQL', 'Git'],
                },
                {
                    'title': 'Frontend React Developer (Remote)',
                    'description': 'Craft clean, accessible SaaS interfaces in React and CSS3.',
                    'responsibilities': 'Build reusable UI components, integrate REST APIs with Axios, and test responsive layouts.',
                    'qualifications': 'Solid JavaScript ES6+, React Hooks, and CSS fundamentals.',
                    'location': 'Remote',
                    'salary_min': 600000,
                    'salary_max': 1100000,
                    'employment_type': Job.EmploymentType.REMOTE,
                    'experience_level': Job.ExperienceLevel.ENTRY,
                    'experience_years_min': 1,
                    'category': 'Frontend Engineering',
                    'skills': ['React', 'JavaScript', 'HTML5', 'CSS3', 'Git'],
                },
            ]

            for item in sample_jobs:
                job, j_created = Job.objects.get_or_create(
                    recruiter=recruiter_profile,
                    company=company,
                    title=item['title'],
                    defaults={
                        'description': item['description'],
                        'responsibilities': item['responsibilities'],
                        'qualifications': item['qualifications'],
                        'location': item['location'],
                        'salary_min': item['salary_min'],
                        'salary_max': item['salary_max'],
                        'employment_type': item['employment_type'],
                        'experience_level': item['experience_level'],
                        'experience_years_min': item['experience_years_min'],
                        'category': item['category'],
                        'vacancies': 2,
                        'application_deadline': timezone.localdate() + timedelta(days=45),
                        'status': Job.Status.PUBLISHED,
                    },
                )
                if j_created:
                    job.required_skills.set(sync_skills_from_names(item['skills']))

        self.stdout.write(self.style.SUCCESS('HireHub demonstration data seeded successfully.'))
