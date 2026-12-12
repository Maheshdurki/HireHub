import api from './api';

export const authApi = {
  registerJobSeeker: (payload) => api.post('/accounts/register/job-seeker/', payload),
  registerRecruiter: (payload) => api.post('/accounts/register/recruiter/', payload),
  login: (payload) => api.post('/accounts/login/', payload),
  logout: (refresh) => api.post('/accounts/logout/', { refresh }),
  getMe: () => api.get('/accounts/me/'),
  forgotPassword: (email) => api.post('/accounts/forgot-password/', { email }),
  resetPassword: (payload) => api.post('/accounts/reset-password/', payload),
  changePassword: (payload) => api.post('/accounts/change-password/', payload),
};

export const publicApi = {
  getHomeSummary: () => api.get('/jobs/home-summary/'),
  getJobs: (params) => api.get('/jobs/', { params }),
  getJobDetail: (id) => api.get(`/jobs/${id}/`),
  getCompanies: (params) => api.get('/companies/', { params }),
  getCompanyDetail: (id) => api.get(`/companies/${id}/`),
  reportJob: (id, payload) => api.post(`/jobs/${id}/report/`, payload),
};

export const jobSeekerApi = {
  getDashboard: () => api.get('/job-seekers/dashboard/'),
  getProfile: () => api.get('/job-seekers/profile/'),
  updateProfile: (data, isMultipart = false) =>
    api.patch('/job-seekers/profile/', data, isMultipart ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined),
  getResume: () => api.get('/job-seekers/resume/'),
  uploadResume: (formData) =>
    api.post('/job-seekers/resume/upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  downloadResume: () =>
    api.get('/job-seekers/resume/download/', { responseType: 'blob' }),
  deleteResume: () => api.delete('/job-seekers/resume/'),
  applyJob: (jobId, coverLetter = '') =>
    api.post(`/jobs/${jobId}/apply/`, { cover_letter: coverLetter }),
  saveJob: (jobId, toggle = false) => api.post(`/jobs/${jobId}/save/`, { toggle }),
  unsaveJob: (jobId) => api.delete(`/jobs/${jobId}/save/`),
  getApplications: (params) => api.get('/job-seekers/applications/', { params }),
  getSavedJobs: (params) => api.get('/job-seekers/saved-jobs/', { params }),
  getInterviews: (params) => api.get('/job-seekers/interviews/', { params }),
};

export const recruiterApi = {
  getDashboard: () => api.get('/recruiters/dashboard/'),
  getProfile: () => api.get('/recruiters/profile/'),
  getCompany: () => api.get('/recruiters/company/'),
  saveCompany: (data, isMultipart = false) =>
    api.post('/recruiters/company/', data, isMultipart ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined),
  getJobs: (params) => api.get('/recruiters/jobs/', { params }),
  getJobDetail: (id) => api.get(`/recruiters/jobs/${id}/`),
  createJob: (data) => api.post('/recruiters/jobs/', data),
  updateJob: (id, data) => api.patch(`/recruiters/jobs/${id}/`, data),
  deleteJob: (id) => api.delete(`/recruiters/jobs/${id}/`),
  getApplicants: (params) => api.get('/recruiters/applicants/', { params }),
  getApplicantDetail: (id) => api.get(`/recruiters/applicants/${id}/`),
  downloadApplicantResume: (applicationId) =>
    api.get(`/recruiters/applicants/${applicationId}/resume/`, { responseType: 'blob' }),
  updateApplicationStatus: (applicationId, payload) =>
    api.patch(`/recruiters/applications/${applicationId}/status/`, payload),
  getInterviews: (params) => api.get('/recruiters/interviews/', { params }),
  scheduleInterview: (payload) => api.post('/recruiters/interviews/', payload),
  updateInterview: (id, payload) => api.patch(`/recruiters/interviews/${id}/`, payload),
};

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard/'),
  getUsers: (params) => api.get('/admin/users/', { params }),
  updateUser: (id, payload) => api.patch(`/admin/users/${id}/`, payload),
  getRecruiters: (params) => api.get('/admin/recruiters/', { params }),
  moderateRecruiter: (id, payload) => api.patch(`/admin/recruiters/${id}/`, payload),
  getCompanies: (params) => api.get('/admin/companies/', { params }),
  updateCompany: (id, payload) => api.patch(`/admin/companies/${id}/`, payload),
  getJobs: (params) => api.get('/admin/jobs/', { params }),
  updateJob: (id, payload) => api.patch(`/admin/jobs/${id}/`, payload),
  deleteJob: (id) => api.delete(`/admin/jobs/${id}/`),
  getApplications: (params) => api.get('/admin/applications/', { params }),
  getReports: (params) => api.get('/admin/reports/', { params }),
  updateReport: (id, payload) => api.patch(`/admin/reports/${id}/`, payload),
  sendAnnouncement: (payload) => api.post('/notifications/announcements/', payload),
};

export const notificationsApi = {
  list: (params) => api.get('/notifications/', { params }),
  unreadCount: () => api.get('/notifications/unread-count/'),
  markRead: (id) => api.patch(`/notifications/${id}/read/`),
  markAllRead: () => api.post('/notifications/mark-all-read/'),
};

export const resumeAnalyzerApi = {
  analyze: (formData) =>
    api.post('/resume-analyzer/analyze/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  history: (params) => api.get('/resume-analyzer/history/', { params }),
};
