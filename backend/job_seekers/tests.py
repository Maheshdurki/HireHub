from datetime import timedelta
from io import BytesIO

from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from django.utils import timezone
from pypdf import PdfWriter
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from companies.models import Company
from jobs.models import Job, Skill


def make_valid_pdf_bytes():
    writer = PdfWriter()
    writer.add_blank_page(width=612, height=792)
    buf = BytesIO()
    writer.write(buf)
    return buf.getvalue()


class JobSeekerWorkflowTests(APITestCase):
    """Tests for Job Seeker profile, secure resume upload/download, job search, save, and apply."""

    def setUp(self):
        self.seeker_user = User.objects.create_user(
            email='candidate@example.com',
            full_name='Neha Sharma',
            password='Password!123',
            role=User.Role.JOB_SEEKER,
        )
        self.seeker_user.job_seeker_profile if hasattr(self.seeker_user, 'job_seeker_profile') else None
        from job_seekers.models import JobSeekerProfile
        self.seeker_profile = JobSeekerProfile.objects.create(user=self.seeker_user)

        self.recruiter_user = User.objects.create_user(
            email='recruiter@example.com',
            full_name='Vikram Rao',
            password='Password!123',
            role=User.Role.RECRUITER,
        )
        from recruiters.models import RecruiterProfile
        self.company = Company.objects.create(
            name='BrightTech Labs',
            industry='Software',
            location='Bengaluru',
            description='Engineering reliable SaaS platforms.',
            contact_email='jobs@brighttech.example',
            is_verified=True,
            verification_status=Company.VerificationStatus.VERIFIED,
        )
        self.recruiter_profile = RecruiterProfile.objects.create(
            user=self.recruiter_user,
            company=self.company,
        )

        python_skill = Skill.objects.create(name='Python')
        django_skill = Skill.objects.create(name='Django')

        self.open_job = Job.objects.create(
            recruiter=self.recruiter_profile,
            company=self.company,
            title='Senior Python Developer',
            description='Build REST APIs with Django and MySQL.',
            responsibilities='Design schemas and write clean endpoints.',
            qualifications='3+ years Python experience.',
            location='Bengaluru',
            salary_min=1200000,
            salary_max=1800000,
            employment_type=Job.EmploymentType.FULL_TIME,
            experience_level=Job.ExperienceLevel.SENIOR,
            experience_years_min=3,
            application_deadline=timezone.localdate() + timedelta(days=20),
            status=Job.Status.PUBLISHED,
        )
        self.open_job.required_skills.add(python_skill, django_skill)

        self.expired_job = Job.objects.create(
            recruiter=self.recruiter_profile,
            company=self.company,
            title='Expired Internship',
            description='Old internship posting.',
            responsibilities='Assist team.',
            qualifications='Enthusiasm.',
            location='Remote',
            employment_type=Job.EmploymentType.INTERNSHIP,
            experience_level=Job.ExperienceLevel.ENTRY,
            application_deadline=timezone.localdate() - timedelta(days=2),
            status=Job.Status.PUBLISHED,
        )

    def _authenticate(self, email, password='Password!123'):
        res = self.client.post(reverse('login'), {'email': email, 'password': password}, format='json')
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_profile_update_and_resume_lifecycle(self):
        self._authenticate('candidate@example.com')

        # Update profile with technical skills
        profile_res = self.client.patch(
            reverse('job-seeker-profile'),
            {
                'headline': 'Full Stack Django & React Developer',
                'current_location': 'Bengaluru',
                'experience_years': 3,
                'technical_skills': ['Python', 'Django', 'React', 'MySQL'],
            },
            format='json',
        )
        self.assertEqual(profile_res.status_code, status.HTTP_200_OK)
        self.assertEqual(set(profile_res.data['technical_skills']), {'Python', 'Django', 'React', 'MySQL'})

        # Reject non-PDF resume
        bad_file = SimpleUploadedFile('resume.txt', b'not a pdf', content_type='text/plain')
        bad_res = self.client.post(reverse('job-seeker-resume-upload'), {'file': bad_file}, format='multipart')
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Upload valid PDF
        pdf_file = SimpleUploadedFile('neha_resume.pdf', make_valid_pdf_bytes(), content_type='application/pdf')
        upload_res = self.client.post(reverse('job-seeker-resume-upload'), {'file': pdf_file}, format='multipart')
        self.assertEqual(upload_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(upload_res.data['resume']['original_filename'], 'neha_resume.pdf')

        # Download resume securely
        dl_res = self.client.get(reverse('job-seeker-resume-download'))
        self.assertEqual(dl_res.status_code, status.HTTP_200_OK)
        self.assertEqual(dl_res['Content-Type'], 'application/pdf')

        # Delete resume
        del_res = self.client.delete(reverse('job-seeker-resume'))
        self.assertEqual(del_res.status_code, status.HTTP_200_OK)

    def test_job_search_save_apply_and_duplicate_prevention(self):
        self._authenticate('candidate@example.com')

        # Search jobs filters out expired jobs by default
        list_res = self.client.get(reverse('public-job-list'), {'search': 'Python', 'location': 'Bengaluru'})
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(list_res.data['count'], 1)
        self.assertEqual(list_res.data['results'][0]['id'], self.open_job.id)

        # Applying without a resume is blocked
        no_resume_res = self.client.post(reverse('job-apply', args=[self.open_job.id]), {}, format='json')
        self.assertEqual(no_resume_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Upload resume
        pdf_file = SimpleUploadedFile('cv.pdf', make_valid_pdf_bytes(), content_type='application/pdf')
        self.client.post(reverse('job-seeker-resume-upload'), {'file': pdf_file}, format='multipart')

        # Applying to expired job is blocked
        expired_res = self.client.post(reverse('job-apply', args=[self.expired_job.id]), {}, format='json')
        self.assertEqual(expired_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Save job
        save_res = self.client.post(reverse('job-save', args=[self.open_job.id]), {}, format='json')
        self.assertEqual(save_res.status_code, status.HTTP_201_CREATED)

        # Apply to open job
        apply_res = self.client.post(
            reverse('job-apply', args=[self.open_job.id]),
            {'cover_letter': 'Excited to contribute to BrightTech.'},
            format='json',
        )
        self.assertEqual(apply_res.status_code, status.HTTP_201_CREATED)

        # Duplicate application prevented
        dup_res = self.client.post(reverse('job-apply', args=[self.open_job.id]), {}, format='json')
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Dashboard reflects real DB count
        dash_res = self.client.get(reverse('job-seeker-dashboard'))
        self.assertEqual(dash_res.status_code, status.HTTP_200_OK)
        self.assertEqual(dash_res.data['metrics']['total_applications'], 1)
        self.assertEqual(dash_res.data['metrics']['saved_jobs'], 1)

    def test_recruiter_cannot_access_job_seeker_endpoints(self):
        self._authenticate('recruiter@example.com')
        res = self.client.get(reverse('job-seeker-profile'))
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
