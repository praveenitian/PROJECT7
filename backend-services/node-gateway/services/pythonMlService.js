const axios = require('axios');

const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || 'http://localhost:8000';
const isLocalTarget =
  PYTHON_SERVICE_URL.includes('localhost') || PYTHON_SERVICE_URL.includes('127.0.0.1');

/**
 * Dedicated Axios client for communicating with the Python FastAPI ML microservice.
 */
const pythonMlClient = axios.create({
  baseURL: PYTHON_SERVICE_URL,
  timeout: 60000, // 60s timeout for NLP + Sentence Transformer inference
  headers: {
    'Content-Type': 'application/json',
  },
  // Bypass HTTP_PROXY env vars for local inter-service communication
  ...(isLocalTarget ? { proxy: false } : {}),
});

/**
 * Create a standardized Error object with an HTTP statusCode.
 * @param {string} message
 * @param {number} statusCode
 * @returns {Error}
 */
const createServiceError = (message, statusCode = 500) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

/**
 * Send extracted resume text and job description text to the Python ML service
 * for spaCy entity extraction, Sentence Transformer embeddings, and ATS scoring.
 *
 * @param {string} resumeText - Plain text extracted from the resume file
 * @param {string} jdText - Target job description text
 * @returns {Promise<{
 *   match_score: number,
 *   ats_score: number,
 *   extracted_entities: {
 *     resume_skills?: string[],
 *     education?: string[],
 *     experience?: string[]
 *   },
 *   missing_skills: string[],
 *   jd_skills: string[]
 * }>}
 */
const analyzeResumeWithML = async (resumeText, jdText) => {
  try {
    const response = await pythonMlClient.post('/api/analyze', {
      resume_text: resumeText,
      jd_text: jdText,
    });

    const data = response.data || {};
    const matchScore = typeof data.match_score === 'number' ? data.match_score : 0;

    return {
      match_score: matchScore,
      ats_score: typeof data.ats_score === 'number' ? data.ats_score : matchScore,
      extracted_entities: data.extracted_entities || {
        resume_skills: [],
        education: [],
        experience: [],
      },
      missing_skills: Array.isArray(data.missing_skills) ? data.missing_skills : [],
      jd_skills: Array.isArray(data.jd_skills) ? data.jd_skills : [],
    };
  } catch (error) {
    // Handle network / service-down errors
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      throw createServiceError(
        `Python ML service is unreachable at ${PYTHON_SERVICE_URL}. Please ensure the FastAPI server is running.`,
        503
      );
    }

    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      throw createServiceError(
        'Python ML service timed out while processing the resume.',
        504
      );
    }

    // Handle HTTP error responses from FastAPI
    if (error.response) {
      const { status, data } = error.response;
      const detail =
        data?.detail && typeof data.detail === 'string'
          ? data.detail
          : Array.isArray(data?.detail)
            ? data.detail.map((d) => d.msg || JSON.stringify(d)).join('; ')
            : 'Python ML service returned an error.';

      if (status === 400 || status === 422) {
        throw createServiceError(`ML validation error: ${detail}`, 400);
      }

      throw createServiceError(`Python ML service error (${status}): ${detail}`, 502);
    }

    throw createServiceError(
      `Unexpected error communicating with Python ML service: ${error.message}`,
      500
    );
  }
};

module.exports = {
  pythonMlClient,
  analyzeResumeWithML,
};
