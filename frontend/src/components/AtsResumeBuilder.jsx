import { useEffect, useState } from 'react';
import {
  FileText,
  Download,
  Pencil,
  Check,
  Copy,
  RotateCw,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';

const AtsResumeBuilder = ({ analysisId, initialAtsResume, onAtsResumeUpdated }) => {
  const [resumeData, setResumeData] = useState(initialAtsResume || null);
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setResumeData(initialAtsResume || null);
    setEditMode(false);
  }, [analysisId, initialAtsResume]);

  const handleGenerate = async (regenerate = false) => {
    if (!analysisId) return;
    setLoading(true);
    try {
      const response = await api.post(`/analysis/${analysisId}/ats-resume`, {
        regenerate,
      });
      const generated = response.data.atsResume;
      setResumeData(generated);
      onAtsResumeUpdated?.(generated);
      toast.success(
        regenerate
          ? 'ATS Resume regenerated!'
          : response.data.cached
            ? 'Loaded saved ATS Resume.'
            : 'ATS-friendly resume generated!'
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || 'Failed to generate ATS resume.'
      );
    } finally {
      setLoading(false);
    }
  };

  const buildPlainText = (data) => {
    if (!data) return '';
    const lines = [];
    const p = data.personalInfo || {};
    if (p.fullName) lines.push(p.fullName.toUpperCase());
    const contacts = [p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio].filter(Boolean);
    if (contacts.length) lines.push(contacts.join(' | '));
    lines.push('');

    if (data.summary) {
      lines.push('PROFESSIONAL SUMMARY');
      lines.push(data.summary);
      lines.push('');
    }
    if (data.skills?.length) {
      lines.push('TECHNICAL SKILLS');
      data.skills.forEach((g) => {
        if (g.items?.length) lines.push(`${g.category}: ${g.items.join(', ')}`);
      });
      lines.push('');
    }
    if (data.experience?.length) {
      lines.push('EXPERIENCE');
      data.experience.forEach((exp) => {
        lines.push(`${exp.role} — ${exp.company}${exp.location ? `, ${exp.location}` : ''} (${exp.duration})`);
        (exp.bullets || []).forEach((b) => lines.push(`• ${b}`));
      });
      lines.push('');
    }
    if (data.projects?.length) {
      lines.push('PROJECTS');
      data.projects.forEach((proj) => {
        lines.push(`${proj.name}${proj.techStack ? ` | ${proj.techStack}` : ''}${proj.duration ? ` (${proj.duration})` : ''}`);
        (proj.bullets || []).forEach((b) => lines.push(`• ${b}`));
      });
      lines.push('');
    }
    if (data.education?.length) {
      lines.push('EDUCATION');
      data.education.forEach((edu) => {
        lines.push(`${edu.degree} — ${edu.institution}${edu.duration ? ` (${edu.duration})` : ''}${edu.score ? ` | ${edu.score}` : ''}`);
      });
      lines.push('');
    }
    if (data.certifications?.length) {
      lines.push('CERTIFICATIONS');
      data.certifications.forEach((c) => lines.push(`• ${c}`));
      lines.push('');
    }
    if (data.achievements?.length) {
      lines.push('ACHIEVEMENTS');
      data.achievements.forEach((a) => lines.push(`• ${a}`));
    }
    return lines.join('\n').trim();
  };

  const handleCopyPlainText = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainText(resumeData));
      setCopied(true);
      toast.success('Plain-text ATS resume copied!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy plain text.');
    }
  };

  const handlePrintPdf = () => {
    if (editMode) setEditMode(false);
    setTimeout(() => {
      window.print();
    }, 60);
  };

  // Empty / Generate State
  if (!resumeData) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-950/40 p-8 sm:p-10 text-center max-w-2xl mx-auto my-2">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 mb-4">
          <FileText className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          ATS-Friendly Single-Column Resume
        </h3>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2 max-w-lg mx-auto leading-relaxed">
          Reformat and optimize your uploaded resume into a clean, single-column,
          ATS-parseable layout aligned with your target job description—strictly
          grounded in your real experience with zero fabricated details.
        </p>
        <button
          type="button"
          disabled={loading}
          onClick={() => handleGenerate(false)}
          className="mt-6 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Building ATS Resume...
            </>
          ) : (
            <>
              <FileText className="w-4 h-4" />
              Generate ATS Resume
            </>
          )}
        </button>
      </div>
    );
  }

  const p = resumeData.personalInfo || {};
  const contactItems = [
    p.email,
    p.phone,
    p.location,
    p.linkedin,
    p.github,
    p.portfolio,
  ].filter(Boolean);

  return (
    <div className="space-y-5">
      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download ATS PDF
          </button>

          <button
            type="button"
            onClick={() => setEditMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
              editMode
                ? 'bg-teal-50 border-teal-200 text-teal-800 dark:bg-teal-500/10 dark:border-teal-500/30 dark:text-teal-400'
                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
            }`}
          >
            {editMode ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Done Editing
              </>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5" />
                Edit Mode
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyPlainText}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Plain Text
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => handleGenerate(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RotateCw className="w-3.5 h-3.5" />
          )}
          Regenerate
        </button>
      </div>

      {/* Authentic Single-Column White A4 Paper Preview */}
      <div className="bg-zinc-100 dark:bg-zinc-950/80 p-3 sm:p-6 rounded-lg border border-zinc-200 dark:border-zinc-800">
        <div
          id="ats-resume-print-sheet"
          className="bg-white text-zinc-900 max-w-[794px] mx-auto p-7 sm:p-10 rounded-sm border border-zinc-200 shadow-sm text-[13px] leading-relaxed"
        >
          {/* Header / Personal Info */}
          <header className="text-center border-b border-zinc-300 pb-3 mb-4">
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
              {p.fullName || 'Candidate Name'}
            </h1>
            {contactItems.length > 0 && (
              <p className="text-xs text-zinc-700 mt-1.5 flex flex-wrap justify-center gap-x-2 gap-y-0.5">
                {contactItems.map((item, idx) => (
                  <span key={idx}>
                    {idx > 0 && <span className="mr-2 text-zinc-400">|</span>}
                    {item}
                  </span>
                ))}
              </p>
            )}
          </header>

          {/* Professional Summary */}
          {(resumeData.summary || editMode) && (
            <section className="mb-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-300 pb-1 mb-2">
                Professional Summary
              </h2>
              {editMode ? (
                <textarea
                  rows={3}
                  value={resumeData.summary || ''}
                  onChange={(e) =>
                    setResumeData((prev) => ({ ...prev, summary: e.target.value }))
                  }
                  className="w-full p-2 rounded border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:border-teal-700"
                />
              ) : (
                <p className="text-zinc-800">{resumeData.summary}</p>
              )}
            </section>
          )}

          {/* Technical Skills */}
          {resumeData.skills?.length > 0 && (
            <section className="mb-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-300 pb-1 mb-2">
                Technical Skills
              </h2>
              <div className="space-y-1">
                {resumeData.skills.map((group, idx) => (
                  <div key={idx} className="text-zinc-800">
                    <span className="font-semibold text-zinc-950">
                      {group.category}:{' '}
                    </span>
                    {editMode ? (
                      <input
                        type="text"
                        value={(group.items || []).join(', ')}
                        onChange={(e) => {
                          const items = e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean);
                          setResumeData((prev) => {
                            const next = [...prev.skills];
                            next[idx] = { ...next[idx], items };
                            return { ...prev, skills: next };
                          });
                        }}
                        className="w-full mt-1 px-2 py-1 rounded border border-zinc-300 text-xs text-zinc-900"
                      />
                    ) : (
                      <span>{(group.items || []).join(', ')}</span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Experience */}
          {resumeData.experience?.length > 0 && (
            <section className="mb-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-300 pb-1 mb-2">
                Experience
              </h2>
              <div className="space-y-3">
                {resumeData.experience.map((exp, idx) => (
                  <div key={idx}>
                    <div className="flex flex-wrap justify-between items-baseline gap-2">
                      <p className="font-bold text-zinc-950">
                        {exp.role}
                        {exp.company ? ` — ${exp.company}` : ''}
                        {exp.location ? `, ${exp.location}` : ''}
                      </p>
                      {exp.duration && (
                        <span className="text-xs font-medium text-zinc-600">
                          {exp.duration}
                        </span>
                      )}
                    </div>
                    {exp.bullets?.length > 0 &&
                      (editMode ? (
                        <textarea
                          rows={Math.max(2, exp.bullets.length)}
                          value={exp.bullets.join('\n')}
                          onChange={(e) => {
                            const bullets = e.target.value
                              .split('\n')
                              .map((b) => b.trim())
                              .filter(Boolean);
                            setResumeData((prev) => {
                              const next = [...prev.experience];
                              next[idx] = { ...next[idx], bullets };
                              return { ...prev, experience: next };
                            });
                          }}
                          className="w-full mt-1 p-2 rounded border border-zinc-300 text-xs text-zinc-900"
                        />
                      ) : (
                        <ul className="list-disc list-outside ml-4 mt-1 space-y-0.5 text-zinc-800">
                          {exp.bullets.map((b, bIdx) => (
                            <li key={bIdx}>{b}</li>
                          ))}
                        </ul>
                      ))}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Projects */}
          {resumeData.projects?.length > 0 && (
            <section className="mb-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-300 pb-1 mb-2">
                Projects
              </h2>
              <div className="space-y-3">
                {resumeData.projects.map((proj, idx) => (
                  <div key={idx}>
                    <div className="flex flex-wrap justify-between items-baseline gap-2">
                      <p className="font-bold text-zinc-950">
                        {proj.name}
                        {proj.techStack && (
                          <span className="font-normal text-zinc-700">
                            {' '}
                            | {proj.techStack}
                          </span>
                        )}
                      </p>
                      {proj.duration && (
                        <span className="text-xs font-medium text-zinc-600">
                          {proj.duration}
                        </span>
                      )}
                    </div>
                    {proj.bullets?.length > 0 &&
                      (editMode ? (
                        <textarea
                          rows={Math.max(2, proj.bullets.length)}
                          value={proj.bullets.join('\n')}
                          onChange={(e) => {
                            const bullets = e.target.value
                              .split('\n')
                              .map((b) => b.trim())
                              .filter(Boolean);
                            setResumeData((prev) => {
                              const next = [...prev.projects];
                              next[idx] = { ...next[idx], bullets };
                              return { ...prev, projects: next };
                            });
                          }}
                          className="w-full mt-1 p-2 rounded border border-zinc-300 text-xs text-zinc-900"
                        />
                      ) : (
                        <ul className="list-disc list-outside ml-4 mt-1 space-y-0.5 text-zinc-800">
                          {proj.bullets.map((b, bIdx) => (
                            <li key={bIdx}>{b}</li>
                          ))}
                        </ul>
                      ))}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Education */}
          {resumeData.education?.length > 0 && (
            <section className="mb-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-300 pb-1 mb-2">
                Education
              </h2>
              <div className="space-y-1.5">
                {resumeData.education.map((edu, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap justify-between items-baseline gap-2"
                  >
                    <div>
                      <span className="font-bold text-zinc-950">
                        {edu.degree}
                      </span>
                      {edu.institution && (
                        <span className="text-zinc-800">
                          {' '}
                          — {edu.institution}
                        </span>
                      )}
                      {edu.score && (
                        <span className="text-zinc-700"> ({edu.score})</span>
                      )}
                    </div>
                    {edu.duration && (
                      <span className="text-xs font-medium text-zinc-600">
                        {edu.duration}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Certifications */}
          {resumeData.certifications?.length > 0 && (
            <section className="mb-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-300 pb-1 mb-2">
                Certifications
              </h2>
              <ul className="list-disc list-outside ml-4 space-y-0.5 text-zinc-800">
                {resumeData.certifications.map((cert, idx) => (
                  <li key={idx}>{cert}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Achievements */}
          {resumeData.achievements?.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-900 border-b border-zinc-300 pb-1 mb-2">
                Achievements
              </h2>
              <ul className="list-disc list-outside ml-4 space-y-0.5 text-zinc-800">
                {resumeData.achievements.map((ach, idx) => (
                  <li key={idx}>{ach}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default AtsResumeBuilder;
