const express = require('express');
const router = express.Router();
const {
  register,
  verifyOtp,
  resendOtp,
  login,
} = require('../controllers/authController');

// POST /api/auth/register - Register user and send 6-digit Email OTP
router.post('/register', register);

// POST /api/auth/verify-otp - Verify Email OTP and issue JWT
router.post('/verify-otp', verifyOtp);

// POST /api/auth/resend-otp - Resend Email OTP (60s cooldown)
router.post('/resend-otp', resendOtp);

// POST /api/auth/login - Authenticate verified user & get token
router.post('/login', login);

module.exports = router;
