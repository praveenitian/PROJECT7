const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/uploadMiddleware');
const {
  analyzeResume,
  getAnalysisHistory,
  getAnalysisById,
} = require('../controllers/analysisController');

// POST /api/analysis/analyze - Protected resume + JD analysis orchestration
router.post('/analyze', verifyToken, upload.single('resume'), analyzeResume);

// GET /api/analysis/history - Fetch authenticated user's past analyses (must precede /:id)
router.get('/history', verifyToken, getAnalysisHistory);

// GET /api/analysis/:id - Fetch single detailed analysis report with ownership check
router.get('/:id', verifyToken, getAnalysisById);

module.exports = router;
