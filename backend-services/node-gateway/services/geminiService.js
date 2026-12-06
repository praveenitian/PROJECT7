const axios = require('axios');

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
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
 * Strip accidental markdown code fences and safely parse JSON returned by Gemini.
 * @param {string} rawText
 * @returns {object}
 */
const parseGeminiJson = (rawText) => {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response from Gemini API.');
  }

  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  const parsed = JSON.parse(cleaned);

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
};

/**
 * Generate structured career insights, resume rewrite suggestions, learning roadmap,
 * and interview preparation questions using Google Gemini API (`gemini-4-hydrogen`).
 *
 * @param {object} params
 * @param {string} params.resumeText
 * @param {string} params.jdText
 * @param {number} params.matchScore
 * @param {string[]} params.missingSkills
 * @param {object} params.extractedEntities
 * @returns {Promise<object>}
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
    const apiKey = getGeminiApiKey();
    const endpoint = `${GEMINI_API_BASE}/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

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
        temperature: 0.3,
      },
    };

    let response;
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        response = await axios.post(endpoint, payload, {
          timeout: 60000,
          headers: { 'Content-Type': 'application/json' },
        });
        break;
      } catch (reqErr) {
        const reqStatus = reqErr.response?.status;
        if ((reqStatus === 503 || reqStatus === 429) && attempt < maxAttempts) {
          const delayMs = attempt * 1500;
          console.warn(
            `[geminiService] ${GEMINI_MODEL} returned ${reqStatus} (attempt ${attempt}/${maxAttempts}). Retrying in ${delayMs}ms...`
          );
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }
        throw reqErr;
      }
    }

    const rawText =
      response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return parseGeminiJson(rawText);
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

module.exports = {
  generateCareerInsights,
};
