import React, { useEffect, useState } from 'react';
import { Download, FileText, Trash2, Upload } from 'lucide-react';
import JobSeekerLayout from '../../layouts/JobSeekerLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorMessage from '../../components/ErrorMessage';
import ConfirmationDialog from '../../components/ConfirmationDialog';
import { jobSeekerApi } from '../../services/hirehubApi';
import { formatDate, formatFileSize, getErrorMessage } from '../../utils/formatters';

export default function ResumeManagementPage() {
  const [resume, setResume] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadResume = async () => {
    setLoading(true);
    try {
      const res = await jobSeekerApi.getResume();
      setResume(res.data.resume);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResume();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please select a PDF file to upload.');
      return;
    }
    if (!selectedFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Only PDF (.pdf) files are accepted.');
      return;
    }
    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('File size must not exceed 5 MB.');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');
    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      const res = await jobSeekerApi.uploadResume(fd);
      setResume(res.data.resume);
      setSelectedFile(null);
      setSuccess(res.data.message);
    } catch (err) {
      setError(getErrorMessage(err, 'Resume upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async () => {
    try {
      const res = await jobSeekerApi.downloadResume();
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', resume?.original_filename || 'resume.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to download resume.'));
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await jobSeekerApi.deleteResume();
      setResume(null);
      setConfirmOpen(false);
      setSuccess('Resume deleted successfully.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <JobSeekerLayout>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Resume Management</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
          Upload your resume in PDF format (max 5 MB). Your file is stored privately and shared only when you apply.
        </p>
      </div>

      <ErrorMessage message={error} onDismiss={() => setError('')} />
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="panel panel-pad">
            <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>Current Resume</h2>
            {!resume ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                No resume uploaded yet. Upload a PDF file using the form on the right.
              </p>
            ) : (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, background: 'var(--bg-primary)', borderRadius: 6, border: '1px solid var(--border-color)' }}>
                  <FileText size={24} color="#244A73" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, wordBreak: 'break-word' }}>{resume.original_filename}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {formatFileSize(resume.file_size)} · Updated {formatDate(resume.updated_at)}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleDownload}>
                    <Download size={14} /> Download PDF
                  </button>
                  <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setConfirmOpen(true)}>
                    <Trash2 size={14} /> Delete Resume
                  </button>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleUpload} className="panel panel-pad">
            <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 14 }}>
              {resume ? 'Replace Existing Resume' : 'Upload PDF Resume'}
            </h2>
            <div className="form-group">
              <label className="form-label" htmlFor="resume-file">Select PDF File</label>
              <input
                id="resume-file"
                type="file"
                accept=".pdf,application/pdf"
                className="form-control"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
              <div className="form-hint">Accepted format: PDF only. Maximum size: 5 MB.</div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={uploading}>
              <Upload size={15} />
              {uploading ? 'Uploading...' : resume ? 'Replace Resume' : 'Upload Resume'}
            </button>
          </form>
        </div>
      )}

      <ConfirmationDialog
        isOpen={confirmOpen}
        title="Delete Resume"
        message="Are you sure you want to delete your uploaded resume? You will need to upload a resume again before applying to new jobs."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </JobSeekerLayout>
  );
}
