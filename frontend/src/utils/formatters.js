/**
 * Format an ISO date string into a concise, readable date/time.
 */
export const formatDate = (isoString) => {
  if (!isoString) return 'N/A';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

/**
 * Truncate a Job Description into a clean sidebar title/snippet.
 */
export const getJdSnippet = (jd = '', maxLength = 48) => {
  const cleaned = jd.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Untitled Analysis';
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength)}...`;
};

/**
 * Return refined semantic color tokens based on score thresholds (<50 rose, 50-75 amber, >75 emerald).
 */
export const getScoreTheme = (score = 0, isDark = false) => {
  if (score > 75) {
    return {
      hex: isDark ? '#34d399' : '#047857', // emerald-400 / emerald-700
      track: isDark ? '#27272a' : '#e4e4e7',
      textClass: 'text-emerald-700 dark:text-emerald-400',
      badgeClass:
        'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
      label: 'Strong Match',
    };
  }
  if (score >= 50) {
    return {
      hex: isDark ? '#fbbf24' : '#B45309', // amber-400 / amber-700
      track: isDark ? '#27272a' : '#e4e4e7',
      textClass: 'text-amber-700 dark:text-amber-400',
      badgeClass:
        'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20',
      label: 'Moderate Match',
    };
  }
  return {
    hex: isDark ? '#fb7185' : '#BE123C', // rose-400 / rose-700
    track: isDark ? '#27272a' : '#e4e4e7',
    textClass: 'text-rose-700 dark:text-rose-400',
    badgeClass:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20',
    label: 'Needs Improvement',
  };
};

/**
 * Normalize analysis payload from either POST /api/analysis/analyze
 * or GET /api/analysis/:id into one consistent shape for the UI.
 */
export const normalizeAnalysis = (raw) => {
  if (!raw) return null;

  const extractedEntities =
    raw.extractedEntities || raw.resumeId?.parsedEntities || {};
  const matchedSkills = Array.isArray(extractedEntities.resume_skills)
    ? extractedEntities.resume_skills
    : [];
  const missingSkills = Array.isArray(raw.missingSkills) ? raw.missingSkills : [];

  return {
    id: raw.analysisId || raw._id,
    resumeId: raw.resumeId?._id || raw.resumeId,
    fileName: raw.fileName || raw.resumeId?.fileName || 'Uploaded Resume',
    jobDescription: raw.jobDescription || '',
    scores: {
      atsScore: Math.round((raw.scores?.atsScore ?? 0) * 10) / 10,
      matchScore: Math.round((raw.scores?.matchScore ?? 0) * 10) / 10,
    },
    extractedEntities: {
      resume_skills: matchedSkills,
      education: Array.isArray(extractedEntities.education)
        ? extractedEntities.education
        : [],
      experience: Array.isArray(extractedEntities.experience)
        ? extractedEntities.experience
        : [],
    },
    jdSkills: Array.isArray(raw.jdSkills) ? raw.jdSkills : [],
    missingSkills,
    generativeInsights: {
      improvedResume: raw.generativeInsights?.improvedResume || {
        summary: '',
        bulletPointRewrites: [],
        formattingTips: [],
      },
      learningRoadmap: Array.isArray(raw.generativeInsights?.learningRoadmap)
        ? raw.generativeInsights.learningRoadmap
        : [],
      interviewPrep: raw.generativeInsights?.interviewPrep || {
        technicalQuestions: [],
        behavioralQuestions: [],
      },
    },
    atsResume: raw.atsResume || null,
    analyzedAt: raw.analyzedAt,
  };
};
