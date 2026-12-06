const mongoose = require('mongoose');

const analysisHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID reference is required'],
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      required: [true, 'Resume ID reference is required'],
    },
    jobDescription: {
      type: String,
      required: [true, 'Job description is required'],
      trim: true,
    },
    scores: {
      matchScore: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
      atsScore: {
        type: Number,
        default: 0,
        min: 0,
        max: 100,
      },
    },
    missingSkills: {
      type: [String],
      default: [],
    },
    generativeInsights: {
      improvedResume: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
      },
      learningRoadmap: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
      },
      interviewPrep: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
      },
    },
    atsResume: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    analyzedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

module.exports = mongoose.model('AnalysisHistory', analysisHistorySchema);
