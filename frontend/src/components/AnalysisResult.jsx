import { useEffect, useState } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import {
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  BookOpen,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Clock,
  Lightbulb,
  GraduationCap,
  Briefcase,
  FileText,
  Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useTheme } from '../context/ThemeContext';
import { formatDate, getScoreTheme } from '../utils/formatters';
import AtsResumeBuilder from './AtsResumeBuilder';

const ScoreDonut = ({ title, subtitle, score, isDark }) => {
  const theme = getScoreTheme(score, isDark);
  const clamped = Math.max(0, Math.min(100, score));
  const data = [
    { name: 'Score', value: clamped },
    { name: 'Remaining', value: 100 - clamped },
  ];

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-xs p-5 flex items-center gap-4 transition-colors duration-200">
      <div className="relative w-24 h-24 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              innerRadius={32}
              outerRadius={42}
              startAngle={90}
              endAngle={-270}
              dataKey="value"
              stroke="none"
              isAnimationActive={false}
            >
              <Cell fill={theme.hex} />
              <Cell fill={theme.track} />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            className={`font-mono tabular-nums text-base font-bold ${theme.textClass}`}
          >
            {clamped}%
          </span>
        </div>
      </div>

      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {title}
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          {subtitle}
        </p>
        <span
          className={`inline-block mt-2 px-2.5 py-0.5 text-xs font-medium rounded-md border ${theme.badgeClass}`}
        >
          {theme.label}
        </span>
      </div>
    </div>
  );
};

const AnalysisResult = ({ analysis, onNewAnalysis }) => {
  const { isDark } = useTheme();
  const [activeTab, setActiveTab] = useState('resume');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [entitiesOpen, setEntitiesOpen] = useState(false);
  const [openBehavioral, setOpenBehavioral] = useState({});
  const [atsResume, setAtsResume] = useState(analysis?.atsResume || null);

  useEffect(() => {
    setAtsResume(analysis?.atsResume || null);
  }, [analysis?.id, analysis?.atsResume]);

  if (!analysis) return null;

  const {
    fileName,
    analyzedAt,
    scores,
    extractedEntities,
    missingSkills,
    generativeInsights,
  } = analysis;

  const matchedSkills = extractedEntities?.resume_skills || [];
  const education = extractedEntities?.education || [];
  const experience = extractedEntities?.experience || [];

  const { improvedResume, learningRoadmap, interviewPrep } = generativeInsights;
  const technicalQuestions = interviewPrep?.technicalQuestions || [];
  const behavioralQuestions = interviewPrep?.behavioralQuestions || [];

  const barData = [
    {
      name: 'Matched Skills',
      count: matchedSkills.length,
      fill: isDark ? '#14B8A6' : '#0F766E',
    },
    {
      name: 'Missing Skills',
      count: missingSkills.length,
      fill: isDark ? '#F43F5E' : '#E11D48',
    },
  ];

  const handleCopySummary = async () => {
    if (!improvedResume?.summary) return;
    try {
      await navigator.clipboard.writeText(improvedResume.summary);
      setCopiedSummary(true);
      toast.success('Optimized summary copied to clipboard!');
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      toast.error('Failed to copy summary.');
    }
  };

  const getPriorityBadge = (priority = 'Medium') => {
    const p = priority.toLowerCase();
    if (p === 'high') {
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20';
    }
    if (p === 'low') {
      return 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700';
    }
    return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20';
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-xs p-5 transition-colors duration-200">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 truncate">
              {fileName}
            </h1>
            <p className="font-mono tabular-nums text-xs text-zinc-500 dark:text-zinc-400">
              Analyzed on {formatDate(analyzedAt)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onNewAnalysis}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white text-white text-sm font-medium transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Analysis
        </button>
      </div>

      {/* 1. Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ScoreDonut
          title="ATS Score"
          subtitle="Keyword & role alignment"
          score={scores.atsScore}
          isDark={isDark}
        />
        <ScoreDonut
          title="Semantic Match"
          subtitle="Vector embedding similarity"
          score={scores.matchScore}
          isDark={isDark}
        />
        <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-xs p-5 flex flex-col justify-between transition-colors duration-200">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Skill Coverage Summary
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Detected by spaCy NLP vs. Job Description
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className="rounded-md bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 p-3">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Matched
              </p>
              <p className="font-mono tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                {matchedSkills.length}
              </p>
            </div>
            <div className="rounded-md bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 p-3">
              <p className="text-xs font-medium text-rose-700 dark:text-rose-400">
                Missing
              </p>
              <p className="font-mono tabular-nums text-2xl font-bold text-rose-700 dark:text-rose-400 mt-0.5">
                {missingSkills.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Skill Gap Analysis Section */}
      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-xs p-6 space-y-6 transition-colors duration-200">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Bar Chart */}
          <div className="lg:w-1/3">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
              Skill Gap Breakdown
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Resume skills vs. missing JD requirements
            </p>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={barData}
                  margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                >
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: isDark ? '#A1A1AA' : '#71717A' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: isDark ? '#A1A1AA' : '#71717A' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? '#27272a' : '#f4f4f5' }}
                    contentStyle={{
                      borderRadius: '8px',
                      backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                      border: `1px solid ${isDark ? '#27272A' : '#E4E4E7'}`,
                      color: isDark ? '#F4F4F5' : '#18181B',
                      fontSize: '12px',
                    }}
                    itemStyle={{
                      color: isDark ? '#F4F4F5' : '#18181B',
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={44}>
                    {barData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Skill Pills */}
          <div className="lg:w-2/3 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <h4 className="flex items-center gap-1.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                Matched Resume Skills{' '}
                <span className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400 font-normal">
                  ({matchedSkills.length})
                </span>
              </h4>
              {matchedSkills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {matchedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-400 dark:text-zinc-500">
                  No skills extracted from resume.
                </p>
              )}
            </div>

            <div>
              <h4 className="flex items-center gap-1.5 text-sm font-semibold text-zinc-800 dark:text-zinc-200 mb-3">
                <AlertCircle className="w-4 h-4 text-rose-700 dark:text-rose-400" />
                Missing JD Skills{' '}
                <span className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400 font-normal">
                  ({missingSkills.length})
                </span>
              </h4>
              {missingSkills.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {missingSkills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-md text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                  Great! No critical missing skills detected.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Collapsible Extracted Entities */}
        <div className="border-t border-zinc-100 dark:border-zinc-800 pt-4">
          <button
            type="button"
            onClick={() => setEntitiesOpen((prev) => !prev)}
            className="flex items-center justify-between w-full text-left text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-teal-700 dark:hover:text-teal-400 transition-colors cursor-pointer"
          >
            <span>
              Extracted Entities (Education &amp; Experience detected by spaCy)
            </span>
            {entitiesOpen ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {entitiesOpen && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 p-4">
                <h5 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
                  <GraduationCap className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  Education
                </h5>
                {education.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300 list-disc list-inside">
                    {education.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-zinc-400 dark:text-zinc-500">
                    No education entities detected.
                  </p>
                )}
              </div>

              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 p-4">
                <h5 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
                  <Briefcase className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  Experience Signals
                </h5>
                {experience.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300 list-disc list-inside">
                    {experience.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-zinc-400 dark:text-zinc-500">
                    No experience entities detected.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. Tabbed Insights Panel */}
      <div className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-xs overflow-hidden transition-colors duration-200">
        {/* Tabs Header */}
        <div className="flex flex-wrap border-b border-zinc-200 dark:border-zinc-800 px-4 gap-6">
          <button
            type="button"
            onClick={() => setActiveTab('resume')}
            className={`inline-flex items-center gap-2 py-3.5 text-sm border-b-2 -mb-px transition-colors cursor-pointer ${
              activeTab === 'resume'
                ? 'border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100 font-semibold'
                : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 font-medium'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            ATS Resume Improvements
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('roadmap')}
            className={`inline-flex items-center gap-2 py-3.5 text-sm border-b-2 -mb-px transition-colors cursor-pointer ${
              activeTab === 'roadmap'
                ? 'border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100 font-semibold'
                : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 font-medium'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Personalized Learning Roadmap
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('interview')}
            className={`inline-flex items-center gap-2 py-3.5 text-sm border-b-2 -mb-px transition-colors cursor-pointer ${
              activeTab === 'interview'
                ? 'border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100 font-semibold'
                : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 font-medium'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Interview Preparation
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ats-resume')}
            className={`inline-flex items-center gap-2 py-3.5 text-sm border-b-2 -mb-px transition-colors cursor-pointer ${
              activeTab === 'ats-resume'
                ? 'border-zinc-900 text-zinc-900 dark:border-zinc-100 dark:text-zinc-100 font-semibold'
                : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 font-medium'
            }`}
          >
            <FileText className="w-4 h-4" />
            ATS Resume
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6">
          {/* TAB 1: ATS Resume Improvements */}
          {activeTab === 'resume' && (
            <div className="space-y-6">
              {/* Optimized Summary */}
              <div className="rounded-lg border border-teal-200 dark:border-teal-500/30 bg-teal-50/40 dark:bg-teal-500/10 p-5">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    ATS-Optimized Professional Summary
                  </h4>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    {copiedSummary ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Summary
                      </>
                    )}
                  </button>
                </div>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {improvedResume?.summary ||
                    'No summary suggestion returned.'}
                </p>
              </div>

              {/* Bullet Point Rewrites */}
              <div>
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  Bullet Point Rewrites (Original vs. Improved)
                </h4>
                {improvedResume?.bulletPointRewrites?.length > 0 ? (
                  <div className="space-y-4">
                    {improvedResume.bulletPointRewrites.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 space-y-3"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="rounded-md bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 p-3">
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                              Original
                            </span>
                            <p className="text-sm text-zinc-700 dark:text-zinc-300 mt-1">
                              {item.original}
                            </p>
                          </div>
                          <div className="rounded-md bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 p-3">
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                              Improved
                            </span>
                            <p className="text-sm text-zinc-900 dark:text-zinc-100 font-medium mt-1">
                              {item.improved}
                            </p>
                          </div>
                        </div>
                        {item.reason && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-start gap-1.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                            <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            <span>{item.reason}</span>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-zinc-400 dark:text-zinc-500">
                    No bullet point rewrites provided.
                  </p>
                )}
              </div>

              {/* Formatting Tips */}
              <div>
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  ATS Formatting &amp; Keyword Checklist
                </h4>
                {improvedResume?.formattingTips?.length > 0 ? (
                  <ul className="space-y-2">
                    {improvedResume.formattingTips.map((tip, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
                      >
                        <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-zinc-400 dark:text-zinc-500">
                    No formatting tips provided.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Personalized Learning Roadmap */}
          {activeTab === 'roadmap' && (
            <div className="space-y-4">
              {learningRoadmap.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {learningRoadmap.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-5 flex flex-col justify-between space-y-4 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800 mb-3">
                          <h4 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                            {item.skill}
                          </h4>
                          <span
                            className={`px-2.5 py-0.5 rounded-md text-xs font-medium border shrink-0 ${getPriorityBadge(
                              item.priority
                            )}`}
                          >
                            {item.priority || 'Medium'} Priority
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 font-mono tabular-nums text-xs text-zinc-500 dark:text-zinc-400 mb-3">
                          <Clock className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                          <span>Est. Time: {item.estimatedTime || '1-2 weeks'}</span>
                        </div>

                        {Array.isArray(item.topics) && item.topics.length > 0 && (
                          <div className="mb-3">
                            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                              Topics to Cover
                            </p>
                            <ul className="space-y-1 text-sm text-zinc-700 dark:text-zinc-300 list-disc list-inside">
                              {item.topics.map((topic, tIdx) => (
                                <li key={tIdx}>{topic}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {item.projectIdea && (
                        <div className="rounded-md bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 p-3">
                          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400 mb-1">
                            Hands-On Project Idea
                          </p>
                          <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                            {item.projectIdea}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-zinc-400 dark:text-zinc-500">
                  No learning roadmap items generated.
                </p>
              )}
            </div>
          )}

          {/* TAB 3: Interview Preparation */}
          {activeTab === 'interview' && (
            <div className="space-y-8">
              {/* Technical Questions */}
              <div>
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  Technical Interview Questions{' '}
                  <span className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400 font-normal">
                    ({technicalQuestions.length})
                  </span>
                </h4>
                {technicalQuestions.length > 0 ? (
                  <div className="space-y-3">
                    {technicalQuestions.map((q, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-zinc-100 dark:border-zinc-800">
                          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            <span className="font-mono tabular-nums text-zinc-400 dark:text-zinc-500 mr-1.5">
                              {idx + 1}.
                            </span>
                            {q.question}
                          </p>
                          {q.focusSkill && (
                            <span className="px-2.5 py-0.5 rounded-md font-mono text-xs font-medium bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-500/10 dark:text-teal-400 dark:border-teal-500/20 shrink-0">
                              {q.focusSkill}
                            </span>
                          )}
                        </div>
                        {Array.isArray(q.keyPointsToCover) &&
                          q.keyPointsToCover.length > 0 && (
                            <div>
                              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                                Key points to cover:
                              </p>
                              <ul className="space-y-1 text-xs text-zinc-700 dark:text-zinc-300 list-disc list-inside">
                                {q.keyPointsToCover.map((pt, pIdx) => (
                                  <li key={pIdx}>{pt}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-zinc-400 dark:text-zinc-500">
                    No technical questions generated.
                  </p>
                )}
              </div>

              {/* Behavioral Questions */}
              <div>
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                  Behavioral Questions{' '}
                  <span className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400 font-normal">
                    ({behavioralQuestions.length})
                  </span>
                </h4>
                {behavioralQuestions.length > 0 ? (
                  <div className="space-y-3">
                    {behavioralQuestions.map((q, idx) => {
                      const isOpen = Boolean(openBehavioral[idx]);
                      return (
                        <div
                          key={idx}
                          className="rounded-lg border border-zinc-200 dark:border-zinc-800 overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setOpenBehavioral((prev) => ({
                                ...prev,
                                [idx]: !prev[idx],
                              }))
                            }
                            className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
                          >
                            <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              <span className="font-mono tabular-nums text-zinc-400 dark:text-zinc-500 mr-1.5">
                                {idx + 1}.
                              </span>
                              {q.question}
                            </span>
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4 text-zinc-400 shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                            )}
                          </button>
                          {isOpen && q.starMethodHint && (
                            <div className="px-4 pb-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60">
                              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400 mb-1">
                                STAR Method Hint
                              </p>
                              <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                                {q.starMethodHint}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-zinc-400 dark:text-zinc-500">
                    No behavioral questions generated.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: ATS Resume Builder */}
          {activeTab === 'ats-resume' && (
            <AtsResumeBuilder
              analysisId={analysis.id}
              initialAtsResume={atsResume}
              onAtsResumeUpdated={setAtsResume}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default AnalysisResult;
