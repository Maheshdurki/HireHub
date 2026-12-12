# HireHub — Full-Stack Job Recruitment and Application Management System

HireHub is a general-purpose online job recruitment platform connecting **Job Seekers**, **Recruiters**, and **Administrators**. Built with a decoupled **React.js** frontend, **Django REST Framework** backend with JWT authentication, and **MySQL** relational database.

---

## Table of Contents

1. [Main Features](#main-features)
2. [Technology Stack](#technology-stack)
3. [Folder Structure](#folder-structure)
4. [Prerequisites](#prerequisites)
5. [Backend Setup (Windows PowerShell)](#backend-setup-windows-powershell)
6. [Frontend Setup (Windows PowerShell)](#frontend-setup-windows-powershell)
7. [Demo Data & Admin Account](#demo-data--admin-account)
8. [API Endpoint Documentation](#api-endpoint-documentation)
9. [Testing Instructions](#testing-instructions)
10. [Deployment Instructions](#deployment-instructions)

---

## Main Features

### Public Website
- Home page with live job/location search, real database statistics, recent jobs, categories, and verified companies.
- Job listing page with search (title, company, skills, location), filters (employment type, experience level, salary range), sorting, and pagination.
- Complete Job Details view with company information and application deadline status.
- Verified Companies directory with open job counts.
- Registration (Job Seeker & Recruiter), Login, Forgot Password, and Reset Password flows.

### Job Seeker Module
- Live dashboard with application totals, review/shortlist counts, upcoming interviews, and skill-based recommendations.
- Complete profile management (headline, summary, education, work experience, technical skills, links, profile picture).
- Private PDF resume management (upload, replace, download, delete, file signature & size validation).
- Apply for open jobs (enforces login, uploaded resume, active status, future deadline, and duplicate prevention).
- Saved jobs bookmarking, application status tracking, scheduled interview viewer, and real-time notifications.
- Deterministic **Resume Analyzer** to compare PDF resumes against selected job postings or custom descriptions, calculate a transparent skill-match score, list matching/missing skills, and provide improvement suggestions.

### Recruiter Module
- Dashboard with active jobs, total applicants, shortlisted candidates, and scheduled interviews.
- Company profile management with logo upload and administrator verification tracking.
- Create, edit, publish, close, and delete job postings.
- View applicants strictly for recruiter-owned jobs, inspect candidate profiles, download resumes securely, update statuses (Shortlist, Reject, Under Review, Selected), and schedule/update interviews (automatically notifying candidates).

### Administrator Module
- Platform overview metrics and analytics (monthly job postings, monthly applications, company-wise postings, status distribution, selection rate).
- User management (search, filter by role, activate/deactivate accounts).
- Recruiter moderation and company verification.
- Job posting moderation, read-only application monitoring, reported job resolution, and platform announcements.

---

## Technology Stack

- **Frontend:** React.js (JavaScript), React Router DOM, Axios, Lucide Icons, HTML5, CSS3
- **Backend:** Python, Django, Django REST Framework, Simple JWT, django-cors-headers, Pillow, pypdf
- **Database:** MySQL 8.0

---

## Folder Structure

```text
HireHub/
├── backend/
│   ├── config/             # Django project settings, URLs, pagination
│   ├── accounts/           # Custom User model, JWT auth, password reset, Admin APIs
│   ├── companies/          # Company model and public verified company endpoints
│   ├── job_seekers/        # JobSeekerProfile, private PDF Resume, seeker endpoints
│   ├── recruiters/         # RecruiterProfile, job CRUD, applicants, interview endpoints
│   ├── jobs/               # Skill, Job, SavedJob, JobReport, public search/apply/save
│   ├── applications/       # JobApplication model and serializers
│   ├── interviews/         # Interview model and serializers
│   ├── notifications/      # Notification model, unread counts, admin announcements
│   ├── resume_analyzer/    # Deterministic PDF skill matcher & analysis history
│   ├── manage.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── styles/
│   │   └── utils/
│   ├── package.json
│   └── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Python** 3.11+
- **Node.js** 18+ and **npm**
- **MySQL Server** 8.0+
- **Git** and **Postman** (optional for API testing)

---

## Backend Setup (Windows PowerShell)

1. **Create the MySQL database:**
   ```powershell
   & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "CREATE DATABASE IF NOT EXISTS hirehub_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   ```

2. **Create and activate a Python virtual environment:**
   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```

3. **Install Python dependencies:**
   ```powershell
   pip install -r requirements.txt
   ```

4. **Configure environment variables:**
   ```powershell
   Copy-Item .env.example .env
   ```
   Edit `backend\.env` and set your `SECRET_KEY`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT`.

5. **Run database migrations:**
   ```powershell
   python manage.py makemigrations
   python manage.py migrate
   ```

6. **Start the Django backend server:**
   ```powershell
   python manage.py runserver
   ```
   The API will be available at `http://127.0.0.1:8000/api/`.

---

## Frontend Setup (Windows PowerShell)

1. **Navigate to `frontend` and install dependencies:**
   ```powershell
   cd frontend
   npm install
   ```

2. **Configure environment variables:**
   ```powershell
   Copy-Item .env.example .env
   ```
   Ensure `REACT_APP_API_BASE_URL=http://127.0.0.1:8000/api` is set in `frontend\.env`.

3. **Start the React development server:**
   ```powershell
   npm start
   ```
   Open `http://localhost:3000` in your browser.

---

## Demo Data & Admin Account

- **Create a custom administrator account:**
  ```powershell
  cd backend
  .\venv\Scripts\python.exe manage.py createsuperuser
  ```

- **Optional demonstration data (development only):**
  ```powershell
  cd backend
  .\venv\Scripts\python.exe manage.py seed_demo
  ```
  This creates sample development accounts in MySQL:
  - Admin: `admin@hirehub.local` / `Admin@1234`
  - Recruiter: `recruiter@novastack.example` / `Recruiter@1234`
  - Job Seeker: `seeker@hirehub.local` / `Seeker@1234`

---

## API Endpoint Documentation

### Authentication (`/api/accounts/`)
- `POST /api/accounts/register/job-seeker/` — Register a job seeker
- `POST /api/accounts/register/recruiter/` — Register a recruiter
- `POST /api/accounts/login/` — Obtain JWT `access` & `refresh` tokens
- `POST /api/accounts/token/refresh/` — Refresh access token
- `POST /api/accounts/logout/` — Blacklist refresh token
- `GET / PATCH /api/accounts/me/` — Current authenticated user
- `POST /api/accounts/forgot-password/` — Request password reset token
- `POST /api/accounts/reset-password/` — Complete password reset

### Public & Jobs (`/api/jobs/`, `/api/companies/`)
- `GET /api/jobs/home-summary/` — Platform statistics, recent jobs, categories, verified companies
- `GET /api/jobs/` — Search, filter, sort, and paginate published jobs
- `GET /api/jobs/{id}/` — Job details
- `POST /api/jobs/{id}/apply/` — Apply to job (Job Seeker)
- `POST / DELETE /api/jobs/{id}/save/` — Save or remove bookmark (Job Seeker)
- `POST /api/jobs/{id}/report/` — Report job posting (Authenticated)
- `GET /api/companies/` — List verified companies with available job counts
- `GET /api/companies/{id}/` — Company details and open roles

### Job Seeker (`/api/job-seekers/`)
- `GET /api/job-seekers/dashboard/` — Live metrics, recent applications, recommendations
- `GET / PUT / PATCH /api/job-seekers/profile/` — Manage seeker profile
- `GET / DELETE /api/job-seekers/resume/` — Resume metadata or deletion
- `POST /api/job-seekers/resume/upload/` — Upload or replace private PDF resume
- `GET /api/job-seekers/resume/download/` — Secure resume download
- `GET /api/job-seekers/applications/` — List submitted applications
- `GET /api/job-seekers/saved-jobs/` — List saved jobs
- `GET /api/job-seekers/interviews/` — List scheduled interviews

### Recruiter (`/api/recruiters/`)
- `GET /api/recruiters/dashboard/` — Recruiter metrics and recent activity
- `GET / POST / PUT / PATCH /api/recruiters/company/` — Create or update company profile
- `GET / POST /api/recruiters/jobs/` — List or create recruiter jobs
- `GET / PUT / PATCH / DELETE /api/recruiters/jobs/{id}/` — Manage owned job
- `GET /api/recruiters/applicants/` — List applicants for recruiter-owned jobs
- `GET /api/recruiters/applicants/{id}/` — View candidate profile and cover letter
- `GET /api/recruiters/applicants/{id}/resume/` — Secure candidate resume download
- `PATCH /api/recruiters/applications/{id}/status/` — Update status & notify candidate
- `GET / POST /api/recruiters/interviews/` — List or schedule interviews
- `GET / PATCH / DELETE /api/recruiters/interviews/{id}/` — Update or cancel interview

### Administrator (`/api/admin/`)
- `GET /api/admin/dashboard/` — Platform counts & monthly/status analytics
- `GET / PATCH /api/admin/users/` & `/api/admin/users/{id}/` — User moderation
- `GET / PATCH /api/admin/recruiters/` & `/api/admin/recruiters/{id}/` — Recruiter approval
- `GET / PATCH /api/admin/companies/` & `/api/admin/companies/{id}/` — Company verification
- `GET / PATCH / DELETE /api/admin/jobs/` & `/api/admin/jobs/{id}/` — Job moderation
- `GET /api/admin/applications/` — Read-only application monitoring
- `GET / PATCH /api/admin/reports/` & `/api/admin/reports/{id}/` — Reported job resolution

### Notifications & Resume Analyzer
- `GET /api/notifications/` — List user notifications
- `GET /api/notifications/unread-count/` — Unread notification count
- `PATCH /api/notifications/{id}/read/` — Mark notification read
- `POST /api/notifications/mark-all-read/` — Mark all notifications read
- `POST /api/notifications/announcements/` — Broadcast announcement (Admin)
- `POST /api/resume-analyzer/analyze/` — Analyze PDF resume vs job requirements
- `GET /api/resume-analyzer/history/` — View past resume analyses

---

## Testing Instructions

### Automated Backend Tests (MySQL)
```powershell
cd backend
.\venv\Scripts\python.exe manage.py test accounts job_seekers recruiters notifications resume_analyzer
```

### Frontend Production Build Verification
```powershell
cd frontend
npm run build
```

---

## Deployment Instructions

1. Set `DEBUG=False` and configure a strong random `SECRET_KEY` in `backend\.env`.
2. Configure `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `FRONTEND_URL` to match your production domain.
3. Enable HTTPS flags in `backend\.env`:
   - `SECURE_SSL_REDIRECT=True`
   - `SESSION_COOKIE_SECURE=True`
   - `CSRF_COOKIE_SECURE=True`
4. Point `DB_HOST`, `DB_NAME`, `DB_USER`, and `DB_PASSWORD` to your managed MySQL 8.0 instance and run `python manage.py migrate`.
5. Run `python manage.py collectstatic` and serve Django behind Gunicorn/Waitress and Nginx.
6. Build the React frontend (`npm run build`) with `REACT_APP_API_BASE_URL` pointing to your production API URL and serve `frontend/build/` via Nginx, Vercel, or Netlify.
7. Keep `backend/private_storage/` outside any public web root so uploaded resumes remain strictly behind authenticated permission-checked API downloads.
