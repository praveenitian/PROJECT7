const axios = require('axios');

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
const GEMINI_FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

/**
 * Retrieve and validate GEMINI_API_KEY from environment variables.
 * @returns {string}
 */
const getGeminiApiKey = () => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_google_gemini_api_key') {
    const err = new Error(
      'GEMINI_API_KEY is not configured in environment variables.'
    );
    err.statusCode = 500;
    throw err;
  }
  return apiKey;
};

/**
 * Strip accidental markdown code fences and parse JSON returned by Gemini.
 * @param {string} rawText
 * @returns {object}
 */
const cleanAndParseJson = (rawText) => {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response from Gemini API.');
  }
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return JSON.parse(cleaned);
};

/**
 * Shared helper to call Gemini generateContent with JSON response mode,
 * retry on 503/429, and automatic fallback to GEMINI_FALLBACK_MODEL on timeout/503.
 * @param {{ systemInstruction: string, userPrompt: string, temperature?: number }} params
 * @returns {Promise<object>}
 */
const callGeminiJson = async ({ systemInstruction, userPrompt, temperature = 0.3 }) => {
  const apiKey = getGeminiApiKey();

  const payload = {
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature,
      maxOutputTokens: 8192,
    },
  };

  const modelsToTry =
    GEMINI_MODEL === GEMINI_FALLBACK_MODEL
      ? [GEMINI_MODEL]
      : [GEMINI_MODEL, GEMINI_FALLBACK_MODEL];

  let lastError;
  for (const modelName of modelsToTry) {
    const endpoint = `${GEMINI_API_BASE}/${modelName}:generateContent?key=${apiKey}`;
    const maxAttempts = modelName === GEMINI_MODEL ? 2 : 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await axios.post(endpoint, payload, {
          timeout: modelName === GEMINI_MODEL ? 45000 : 60000,
          headers: { 'Content-Type': 'application/json' },
        });
        const rawText =
          response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return cleanAndParseJson(rawText);
      } catch (reqErr) {
        lastError = reqErr;
        const reqStatus = reqErr.response?.status;
        const isTimeout =
          reqErr.code === 'ECONNABORTED' ||
          reqErr.message?.toLowerCase().includes('timeout');
        const isParseErr = reqErr instanceof SyntaxError;
        const isTransient = reqStatus === 503 || reqStatus === 429 || isTimeout || isParseErr;

        if (isTransient && attempt < maxAttempts) {
          const delayMs = 1500;
          console.warn(
            `[geminiService] ${modelName} failed (${reqStatus || reqErr.code || 'timeout'}). Retrying in ${delayMs}ms...`
          );
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }

        if (isTransient && modelName !== GEMINI_FALLBACK_MODEL) {
          console.warn(
            `[geminiService] ${modelName} unavailable/timed out. Falling back to ${GEMINI_FALLBACK_MODEL}...`
          );
          break;
        }

        throw reqErr;
      }
    }
  }

  throw lastError;
};

/**
 * Build a safe fallback structure if Gemini API fails, hits rate limits, or returns malformed JSON.
 * @param {string[]} missingSkills
 * @param {string} reason
 * @returns {object}
 */
const buildFallbackInsights = (
  missingSkills = [],
  reason = 'AI insights temporarily unavailable.'
) => ({
  improvedResume: {
    summary:
      'Tailor your professional summary to highlight measurable impact and directly align with the core requirements in the job description.',
    bulletPointRewrites: [],
    formattingTips: [
      'Use standard section headings (Experience, Education, Skills) for optimal ATS parsing.',
      'Quantify achievements with metrics (e.g., latency reduced by 30%, served 10k+ users).',
      'Mirror exact keywords from the target job description where applicable.',
    ],
  },
  learningRoadmap: (missingSkills || []).slice(0, 5).map((skill, index) => ({
    skill,
    priority: index < 2 ? 'High' : 'Medium',
    estimatedTime: '1-2 weeks',
    topics: [`Core concepts of ${skill}`, `Production best practices for ${skill}`],
    projectIdea: `Build a small end-to-end mini-project integrating ${skill} into your existing stack.`,
  })),
  interviewPrep: {
    technicalQuestions: (missingSkills || []).slice(0, 3).map((skill) => ({
      question: `How would you design and implement a production feature using ${skill}?`,
      focusSkill: skill,
      keyPointsToCover: [
        'Architecture and trade-offs',
        'Error handling and scalability',
        'Testing and deployment considerations',
      ],
    })),
    behavioralQuestions: [
      {
        question:
          'Tell me about a time you had to quickly learn a new technology to deliver a project.',
        starMethodHint:
          'Situation: project constraint; Task: what needed to be learned; Action: structured learning & prototyping; Result: measurable delivery outcome.',
      },
    ],
  },
  _fallback: true,
  _fallbackReason: reason,
});

/**
 * Generate structured career insights, resume rewrite suggestions, learning roadmap,
 * and interview preparation questions using Google Gemini API.
 */
const generateCareerInsights = async ({
  resumeText,
  jdText,
  matchScore,
  missingSkills = [],
  extractedEntities = {},
}) => {
  const systemInstruction = `You are an Expert Senior Technical Recruiter, ATS Optimization Specialist, and Career Coach.
Your task is to analyze a candidate's actual resume (their projects, work experience, and skills) against a target Job Description and the quantitative NLP/ML signals provided.
Every recommendation MUST be deeply specific to the candidate's real projects/experience and the target JD—never output generic boilerplate.
You MUST respond strictly with valid JSON matching the exact requested schema. Do not include markdown fences or extra commentary.`;

  const userPrompt = `Analyze the following candidate profile and target Job Description, then produce highly personalized, actionable career insights.

### Quantitative ML & NLP Analysis:
- Semantic Match Score: ${matchScore}%
- Extracted Resume Entities: ${JSON.stringify(extractedEntities)}
- Missing Skills (Required by JD but absent in Resume): ${JSON.stringify(missingSkills)}

### Candidate Resume Text:
"""
${resumeText.slice(0, 12000)}
"""

### Target Job Description:
"""
${jdText.slice(0, 8000)}
"""

### Required JSON Output Schema:
{
  "improvedResume": {
    "summary": "ATS-optimized professional summary referencing the candidate's actual background and tailored to the target JD",
    "bulletPointRewrites": [
      {
        "original": "exact weak bullet or phrase copied from the candidate's resume",
        "improved": "stronger, quantified, action-verb-led rewrite aligned with the target JD",
        "reason": "specific explanation of why this rewrite improves ATS & recruiter impact"
      }
    ],
    "formattingTips": ["specific actionable ATS formatting or keyword placement tip based on this resume"]
  },
  "learningRoadmap": [
    {
      "skill": "missing skill name (cover items from Missing Skills)",
      "priority": "High | Medium | Low",
      "estimatedTime": "realistic duration e.g., 1 week",
      "topics": ["specific subtopic 1 for this skill", "specific subtopic 2 for this skill"],
      "projectIdea": "unique, concrete hands-on mini-project connecting this skill to the candidate's existing resume projects and target JD"
    }
  ],
  "interviewPrep": {
    "technicalQuestions": [
      {
        "question": "deep technical question referencing both the candidate's stack/projects and the target JD requirements",
        "focusSkill": "skill being tested",
        "keyPointsToCover": ["concrete technical point 1", "concrete technical point 2"]
      }
    ],
    "behavioralQuestions": [
      {
        "question": "behavioral interview question tailored to the candidate's experience and target role",
        "starMethodHint": "concise STAR method guidance referencing the candidate's background"
      }
    ]
  }
}

Strict Constraints:
- Provide 3 to 5 bulletPointRewrites grounded in exact lines from the candidate's resume.
- For learningRoadmap, generate distinct, non-repetitive topics and project ideas for each missing skill (if missingSkills is empty, suggest advanced upskilling topics from the JD).
- Provide 4 to 5 technicalQuestions and 3 behavioralQuestions.`;

  try {
    const parsed = await callGeminiJson({ systemInstruction, userPrompt, temperature: 0.3 });
    return {
      improvedResume: {
        summary: parsed?.improvedResume?.summary || '',
        bulletPointRewrites: Array.isArray(parsed?.improvedResume?.bulletPointRewrites)
          ? parsed.improvedResume.bulletPointRewrites
          : [],
        formattingTips: Array.isArray(parsed?.improvedResume?.formattingTips)
          ? parsed.improvedResume.formattingTips
          : [],
      },
      learningRoadmap: Array.isArray(parsed?.learningRoadmap)
        ? parsed.learningRoadmap
        : [],
      interviewPrep: {
        technicalQuestions: Array.isArray(parsed?.interviewPrep?.technicalQuestions)
          ? parsed.interviewPrep.technicalQuestions
          : [],
        behavioralQuestions: Array.isArray(parsed?.interviewPrep?.behavioralQuestions)
          ? parsed.interviewPrep.behavioralQuestions
          : [],
      },
    };
  } catch (error) {
    const status = error.response?.status || error.status || error.statusCode;
    const apiErrorMsg = error.response?.data
      ? JSON.stringify(error.response.data)
      : error?.message || String(error);

    console.error(
      'Gemini API Error:',
      apiErrorMsg,
      status ? `(status: ${status})` : ''
    );

    const isMissingKey =
      status === 500 && error.message?.includes('GEMINI_API_KEY');
    const isRateLimit =
      status === 429 ||
      apiErrorMsg.toLowerCase().includes('quota') ||
      apiErrorMsg.toLowerCase().includes('rate');

    return buildFallbackInsights(
      missingSkills,
      isMissingKey
        ? 'GEMINI_API_KEY is not configured in .env. Showing structured fallback insights.'
        : isRateLimit
          ? 'Gemini API rate limit reached. Showing structured fallback insights.'
          : `Gemini insight generation failed: ${apiErrorMsg}`
    );
  }
};

/**
 * Generate a strictly grounded, single-column ATS-friendly resume JSON from the user's
 * actual uploaded resume and tailored to their target Job Description.
 */
const generateAtsFriendlyResume = async ({
  resumeText,
  jdText,
  matchedSkills = [],
  missingSkills = [],
}) => {
  const systemInstruction = `You are a Principal Technical Resume Writer and ATS Formatting Specialist.
CRITICAL ANTI-HALLUCINATION RULE:
Use ONLY factual information present in the candidate's uploaded resume text (name, contact details, links, education, CGPA/grades, dates, companies, job titles, projects, certifications, achievements).
NEVER invent fake jobs, fake degrees, fake companies, fake metrics/numbers, or fake skills the candidate does not possess.
Rewrite existing bullet points using strong action verbs and crisp ATS-friendly phrasing aligned with the target Job Description terminology where truthful.
Omit empty sections gracefully by returning empty strings or empty arrays.
Respond strictly with valid JSON matching the exact schema.`;

  const userPrompt = `Reformat and optimize the candidate's uploaded resume into a clean, single-column ATS-parseable JSON structure tailored to the target Job Description.

### Candidate's Uploaded Resume Text (SOURCE OF TRUTH):
"""
${resumeText.slice(0, 14000)}
"""

### Target Job Description (FOR TERMINOLOGY & ALIGNMENT ONLY):
"""
${jdText.slice(0, 6000)}
"""

### Verified Matched Skills: ${JSON.stringify(matchedSkills)}
### Missing Skills (DO NOT fabricate these into the resume): ${JSON.stringify(missingSkills)}

### Required JSON Output Schema:
{
  "personalInfo": {
    "fullName": "",
    "email": "",
    "phone": "",
    "location": "",
    "linkedin": "",
    "github": "",
    "portfolio": ""
  },
  "summary": "2-3 line crisp, role-aligned professional summary grounded strictly in the candidate's real experience",
  "skills": [
    { "category": "e.g., Languages", "items": ["..."] }
  ],
  "experience": [
    {
      "role": "",
      "company": "",
      "location": "",
      "duration": "",
      "bullets": ["..."]
    }
  ],
  "projects": [
    {
      "name": "",
      "techStack": "",
      "duration": "",
      "bullets": ["..."]
    }
  ],
  "education": [
    {
      "degree": "",
      "institution": "",
      "duration": "",
      "score": ""
    }
  ],
  "certifications": ["..."],
  "achievements": ["..."]
}`;

  try {
    const parsed = await callGeminiJson({ systemInstruction, userPrompt, temperature: 0.2 });

    return {
      personalInfo: {
        fullName: parsed?.personalInfo?.fullName || '',
        email: parsed?.personalInfo?.email || '',
        phone: parsed?.personalInfo?.phone || '',
        location: parsed?.personalInfo?.location || '',
        linkedin: parsed?.personalInfo?.linkedin || '',
        github: parsed?.personalInfo?.github || '',
        portfolio: parsed?.personalInfo?.portfolio || '',
      },
      summary: parsed?.summary || '',
      skills: Array.isArray(parsed?.skills) ? parsed.skills : [],
      experience: Array.isArray(parsed?.experience) ? parsed.experience : [],
      projects: Array.isArray(parsed?.projects) ? parsed.projects : [],
      education: Array.isArray(parsed?.education) ? parsed.education : [],
      certifications: Array.isArray(parsed?.certifications) ? parsed.certifications : [],
      achievements: Array.isArray(parsed?.achievements) ? parsed.achievements : [],
    };
  } catch (error) {
    const status = error.response?.status || error.status || error.statusCode;
    const apiErrorMsg = error.response?.data
      ? JSON.stringify(error.response.data)
      : error?.message || String(error);
    console.error('Gemini ATS Resume Error:', apiErrorMsg, status ? `(status: ${status})` : '');

    const err = new Error('Failed to generate ATS-friendly resume. Please try again.');
    err.statusCode = status === 429 || status === 503 ? 503 : 502;
    throw err;
  }
};

module.exports = {
  generateCareerInsights,
  generateAtsFriendlyResume,
};
