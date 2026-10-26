const express = require('express');
const router = express.Router();
const upload = require('../middlewares/uploadMiddleware');
const { uploadResume, getResumeById } = require('../controllers/resumeController');

/**
 * Optional token verification helper to extract user if token is present,
 * without blocking unauthenticated requests during development/testing.
 */
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const jwt = require('jsonwebtoken');
    try {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_secret');
      req.user = decoded;
    } catch {
      // Ignore token failure for optionalAuth
    }
  }
  next();
};

// POST /api/resumes/upload - Upload resume document (field: "resume" or "file")
router.post(
  '/upload',
  optionalAuth,
  upload.single('resume'),
  uploadResume
);

// GET /api/resumes/:id - Fetch resume details
router.get('/:id', optionalAuth, getResumeById);

module.exports = router;
