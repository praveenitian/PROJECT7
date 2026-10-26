const mongoose = require('mongoose');
const Resume = require('../models/Resume');

/**
 * @desc    Upload and persist a resume file
 * @route   POST /api/resumes/upload
 * @access  Public or Protected (supports both req.user and req.body.userId)
 */
const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No resume file uploaded. Please attach a PDF, DOCX, DOC, or TXT file using field name "resume".',
      });
    }

    // Determine user ID (from JWT middleware if present, or body, or generate a dummy ID for testing)
    const userId =
      req.user?.userId ||
      req.body.userId ||
      new mongoose.Types.ObjectId();

    // Construct relative or accessible URL/path for the file
    const fileUrl = `/uploads/resumes/${req.file.filename}`;

    // Create Resume record in MongoDB
    const resume = await Resume.create({
      userId,
      fileUrl,
      fileName: req.file.originalname,
      parsedEntities: {}, // Placeholder to be populated by Python FastAPI ML service in subsequent phases
      uploadedAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: 'Resume uploaded successfully.',
      data: {
        resumeId: resume._id,
        userId: resume.userId,
        fileUrl: resume.fileUrl,
        fileName: resume.fileName,
        sizeBytes: req.file.size,
        mimeType: req.file.mimetype,
        uploadedAt: resume.uploadedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get resume details by ID (Stub for future phases)
 * @route   GET /api/resumes/:id
 * @access  Public / Protected
 */
const getResumeById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Resume ID format.',
      });
    }

    const resume = await Resume.findById(id);
    if (!resume) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found.',
      });
    }

    return res.status(200).json({
      success: true,
      data: resume,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadResume,
  getResumeById,
};
