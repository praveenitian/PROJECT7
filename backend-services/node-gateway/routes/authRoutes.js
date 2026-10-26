const express = require('express');
const router = express.Router();
const { register, login } = require('../controllers/authController');

// POST /api/auth/register - Register user
router.post('/register', register);

// POST /api/auth/login - Authenticate user & get token
router.post('/login', login);

module.exports = router;
