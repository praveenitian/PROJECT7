const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID reference is required'],
    },
    fileUrl: {
      type: String,
      required: [true, 'File URL or path is required'],
      trim: true,
    },
    fileName: {
      type: String,
      trim: true,
    },
    rawText: {
      type: String,
      default: '',
    },
    parsedEntities: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

module.exports = mongoose.model('Resume', resumeSchema);
