const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Resume = require('../models/Resume');
const AnalysisHistory = require('../models/AnalysisHistory');
const { extractTextFromFile, cleanupFile } = require('../services/fileParserService');
const { analyzeResumeWithML } = require('../services/pythonMlService');
const {
  generateCareerInsights,
  generateAtsFriendlyResume,
} = require('../services/geminiService');

/**
 * @desc    Analyze an uploaded resume against a job description using Python ML + Gemini AI
 * @route   POST /api/analysis/analyze
 * @access  Private (JWT required)
 */
const analyzeResume = async (req, res, next) => {
  let resumeSaved = false;

  try {
    const userId = req.user?.userId;
    const jobDescription = req.body?.jobDescription?.trim();

    // 1. Validate inputs
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Resume file is required. Please upload a PDF, DOCX, DOC, or TXT file using field name "resume".',
      });
    }

    if (!jobDescription || jobDescription.length < 10) {
      await cleanupFile(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'A valid jobDescription (at least 10 characters) is required.',
      });
    }

    // 2. Extract plain text from uploaded resume file
    const resumeText = await extractTextFromFile(req.file.path, req.file.originalname);

    // 3. Call Python FastAPI ML microservice for NLP entities, embeddings & ATS score
    const mlResult = await analyzeResumeWithML(resumeText, jobDescription);

    // 4. Create or update Resume document in MongoDB with extracted entities
    const fileUrl = `/uploads/resumes/${req.file.filename}`;
    let resume;

    if (req.body.resumeId && mongoose.Types.ObjectId.isValid(req.body.resumeId)) {
      resume = await Resume.findOneAndUpdate(
        { _id: req.body.resumeId, userId },
        {
          fileUrl,
          fileName: req.file.originalname,
          rawText: resumeText,
          parsedEntities: mlResult.extracted_entities,
          uploadedAt: new Date(),
        },
        { new: true }
      );
    }

    if (!resume) {
      resume = await Resume.create({
        userId,
        fileUrl,
        fileName: req.file.originalname,
        rawText: resumeText,
        parsedEntities: mlResult.extracted_entities,
        uploadedAt: new Date(),
      });
    }
    resumeSaved = true;

    // 5. Generate tailored resume rewrites, learning roadmap & interview prep via Gemini
    const generativeInsights = await generateCareerInsights({
      resumeText,
      jdText: jobDescription,
      matchScore: mlResult.match_score,
      missingSkills: mlResult.missing_skills,
      extractedEntities: mlResult.extracted_entities,
    });

    // 6. Persist aggregated analysis to MongoDB AnalysisHistory collection
    const analysisRecord = await AnalysisHistory.create({
      userId,
      resumeId: resume._id,
      jobDescription,
      scores: {
        matchScore: mlResult.match_score,
        atsScore: mlResult.ats_score,
      },
      missingSkills: mlResult.missing_skills,
      generativeInsights,
      analyzedAt: new Date(),
    });

    // 7. Return HTTP 201 with complete aggregated payload for React dashboard
    return res.status(201).json({
      success: true,
      message: 'Resume analysis completed successfully.',
      data: {
        analysisId: analysisRecord._id,
        resumeId: resume._id,
        fileName: resume.fileName,
        fileUrl: resume.fileUrl,
        scores: analysisRecord.scores,
        extractedEntities: resume.parsedEntities,
        jdSkills: mlResult.jd_skills,
        missingSkills: analysisRecord.missingSkills,
        generativeInsights: analysisRecord.generativeInsights,
        atsResume: analysisRecord.atsResume || null,
        analyzedAt: analysisRecord.analyzedAt,
      },
    });
  } catch (error) {
    // Clean up orphaned uploaded file if Resume record was not persisted
    if (req.file && !resumeSaved) {
      await cleanupFile(req.file.path);
    }

    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

/**
 * @desc    Get all past analyses for the authenticated user (newest first)
 * @route   GET /api/analysis/history
 * @access  Private (JWT required)
 */
const getAnalysisHistory = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    const history = await AnalysisHistory.find({ userId })
      .populate('resumeId', 'fileName fileUrl uploadedAt')
      .sort({ analyzedAt: -1 });

    return res.status(200).json({
      success: true,
      count: history.length,
      data: history,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single detailed analysis report by ID (verifying user ownership)
 * @route   GET /api/analysis/:id
 * @access  Private (JWT required)
 */
const getAnalysisById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid analysis ID format.',
      });
    }

    const analysis = await AnalysisHistory.findOne({ _id: id, userId }).populate(
      'resumeId',
      'fileName fileUrl parsedEntities uploadedAt'
    );

    if (!analysis) {
      return res.status(404).json({
        success: false,
        message: 'Analysis report not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate (or return cached) ATS-friendly single-column resume JSON for an analysis
 * @route   POST /api/analysis/:id/ats-resume
 * @access  Private (JWT required)
 */
const generateAtsResume = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;
    const regenerate = req.body?.regenerate === true;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid analysis ID format.',
      });
    }

    const analysis = await AnalysisHistory.findOne({ _id: id, userId }).populate(
      'resumeId'
    );

    if (!analysis) {
      return res.status(404).json({
        success: false,
        message: 'Analysis report not found.',
      });
    }

    // Return cached ATS resume unless explicit regeneration is requested
    if (analysis.atsResume && !regenerate) {
      return res.status(200).json({
        success: true,
        cached: true,
        atsResume: analysis.atsResume,
      });
    }

    let resumeText = analysis.resumeId?.rawText?.trim() || '';

    // Fallback: try reading local file if rawText wasn't stored on an older record
    if (!resumeText && analysis.resumeId?.fileUrl) {
      const localPath = path.join(
        __dirname,
        '..',
        analysis.resumeId.fileUrl.replace(/^\/+/, '')
      );
      if (fs.existsSync(localPath)) {
        resumeText = await extractTextFromFile(
          localPath,
          analysis.resumeId.fileName
        );
        analysis.resumeId.rawText = resumeText;
        await analysis.resumeId.save();
      }
    }

    if (!resumeText) {
      return res.status(400).json({
        success: false,
        message:
          'Original resume text is unavailable for this older analysis. Please upload your resume again to generate an ATS Resume.',
      });
    }

    const atsResume = await generateAtsFriendlyResume({
      resumeText,
      jdText: analysis.jobDescription,
      matchedSkills: analysis.resumeId?.parsedEntities?.resume_skills || [],
      missingSkills: analysis.missingSkills || [],
    });

    analysis.atsResume = atsResume;
    await analysis.save();

    return res.status(200).json({
      success: true,
      cached: false,
      atsResume,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

module.exports = {
  analyzeResume,
  getAnalysisHistory,
  getAnalysisById,
  generateAtsResume,
};
