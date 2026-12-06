import { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  FileText,
  X,
  ScanLine,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { normalizeAnalysis } from '../utils/formatters';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB (matches backend Multer limit)
const ALLOWED_EXTENSIONS = ['.pdf', '.docx'];

const PIPELINE_STEPS = [
  'Parsing resume with spaCy NLP...',
  'Calculating semantic vector similarity...',
  'Generating skill-gap roadmap & interview prep...',
];

const UploadForm = ({ onAnalysisComplete }) => {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!submitting) {
      setStepIndex(0);
      return undefined;
    }

    const interval = setInterval(() => {
      setStepIndex((prev) =>
        prev < PIPELINE_STEPS.length - 1 ? prev + 1 : prev
      );
    }, 2800);

    return () => clearInterval(interval);
  }, [submitting]);

  const validateAndSetFile = (candidate) => {
    if (!candidate) return;
    const lowerName = candidate.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext)
    );

    if (!hasValidExt) {
      toast.error('Only PDF (.pdf) and Word (.docx) resumes are supported.');
      return;
    }

    if (candidate.size > MAX_FILE_SIZE_BYTES) {
      toast.error('File size exceeds the 10MB maximum limit.');
      return;
    }

    setFile(candidate);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    validateAndSetFile(droppedFile);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!file) {
      toast.error('Please upload your resume (PDF or DOCX).');
      return;
    }

    const trimmedJd = jobDescription.trim();
    if (trimmedJd.length < 10) {
      toast.error('Please enter a Job Description (at least 10 characters).');
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);
    formData.append('jobDescription', trimmedJd);

    setSubmitting(true);
    try {
      const response = await api.post('/analysis/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const normalized = normalizeAnalysis(response.data.data);
      toast.success('Resume analysis complete!');
      onAnalysisComplete(normalized);
    } catch (error) {
      const message =
        error.response?.data?.message ||
        'Analysis failed. Please verify backend services are running.';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
          New Resume Analysis
        </h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
          ATS scoring, skill-gap breakdown, and role-specific preparation
          tailored to your target job description.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-xs p-6 sm:p-8 space-y-6 transition-colors duration-200"
      >
        {/* Drag & Drop File Upload */}
        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
            Resume File{' '}
            <span className="text-zinc-400 dark:text-zinc-500 font-normal">
              (PDF or DOCX, max 10MB)
            </span>
          </label>

          {!file ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-teal-600 dark:border-teal-500 bg-teal-50/40 dark:bg-teal-950/20'
                  : 'border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900/50 hover:border-teal-600 dark:hover:border-teal-500 hover:bg-teal-50/30 dark:hover:bg-teal-950/20'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx"
                onChange={(e) => validateAndSetFile(e.target.files?.[0])}
                className="hidden"
              />
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 mb-3">
                <UploadCloud className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Drop your resume here, or{' '}
                <span className="text-teal-700 dark:text-teal-400 underline underline-offset-2">
                  browse files
                </span>
              </p>
              <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">
                Supports .pdf and .docx up to 10MB
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 p-4 rounded-lg border border-teal-200 dark:border-teal-500/30 bg-teal-50/50 dark:bg-teal-500/10">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-md bg-teal-700 dark:bg-teal-600 text-white flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                    {file.name}
                  </p>
                  <p className="font-mono tabular-nums text-xs text-zinc-500 dark:text-zinc-400">
                    {formatFileSize(file.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                aria-label="Remove selected file"
                className="p-1.5 rounded-md text-zinc-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Job Description Textarea */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="job-description"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Target Job Description
            </label>
            <span
              className={`font-mono tabular-nums text-xs ${
                jobDescription.trim().length >= 10
                  ? 'text-zinc-400 dark:text-zinc-500'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {jobDescription.length} chars
            </span>
          </div>
          <textarea
            id="job-description"
            rows={7}
            disabled={submitting}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the full job description (required skills, responsibilities, qualifications)..."
            className="w-full px-4 py-3 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950/60 text-sm text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-600 dark:focus:border-teal-500 transition-colors resize-y disabled:bg-zinc-50 dark:disabled:bg-zinc-900"
          />
        </div>

        {/* Multi-step Loading Progress */}
        {submitting && (
          <div className="rounded-lg bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5">
            {PIPELINE_STEPS.map((label, idx) => {
              const isDone = idx < stepIndex;
              const isCurrent = idx === stepIndex;
              return (
                <div key={label} className="flex items-center gap-2.5 text-sm">
                  {isDone ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  ) : isCurrent ? (
                    <Loader2 className="w-4 h-4 text-teal-700 dark:text-teal-400 animate-spin shrink-0" />
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-zinc-300 dark:border-zinc-700 shrink-0" />
                  )}
                  <span
                    className={
                      isCurrent
                        ? 'font-medium text-teal-800 dark:text-teal-400'
                        : isDone
                          ? 'text-zinc-600 dark:text-zinc-300'
                          : 'text-zinc-400 dark:text-zinc-500'
                    }
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-md bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-sm transition-colors cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Running Analysis Pipeline...
            </>
          ) : (
            <>
              <ScanLine className="w-4 h-4" />
              Analyze Resume
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default UploadForm;
