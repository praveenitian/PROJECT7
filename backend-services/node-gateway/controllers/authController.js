const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { sendOtpEmail } = require('../services/emailService');

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds

/**
 * Generate JWT token
 * @param {string} userId
 * @param {string} email
 * @returns {string}
 */
const generateToken = (userId, email) => {
  const secret = process.env.JWT_SECRET || 'default_secret';
  return jwt.sign({ userId, email }, secret, {
    expiresIn: '7d',
  });
};

/**
 * Generate a cryptographically secure 6-digit OTP and its SHA-256 hash.
 * @returns {{ otp: string, otpHash: string, otpExpires: Date, now: Date }}
 */
const createOtpPayload = () => {
  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = hashOtp(otp);
  const now = new Date();
  const otpExpires = new Date(now.getTime() + OTP_EXPIRY_MS);
  return { otp, otpHash, otpExpires, now };
};

/**
 * Hash an OTP string using SHA-256.
 * @param {string} otp
 * @returns {string}
 */
const hashOtp = (otp) =>
  crypto.createHash('sha256').update(String(otp).trim()).digest('hex');

/**
 * Attempt to send OTP email, with a non-production dev fallback if outbound SMTP is blocked.
 * @param {string} email
 * @param {string} name
 * @param {string} otp
 * @returns {Promise<{ emailSent: boolean, notice?: string }>}
 */
const deliverOtpWithFallback = async (email, name, otp) => {
  try {
    await sendOtpEmail(email, name, otp);
    return { emailSent: true };
  } catch (emailErr) {
    // Re-throw configuration errors (e.g., missing EMAIL_USER/EMAIL_PASS)
    if (emailErr.statusCode === 500) {
      throw emailErr;
    }

    console.warn(
      `[authController] SMTP delivery failed (${emailErr.code || emailErr.message}).`
    );

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV OTP] Verification code for ${email}: ${otp}`);
      return {
        emailSent: false,
        notice: 'SMTP blocked on this network — check Node Gateway terminal for your dev OTP.',
      };
    }

    throw emailErr;
  }
};

/**
 * @desc    Register a new user (or re-issue OTP for an unverified account)
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const trimmedName = name.trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    // Verified account already exists
    if (existingUser && existingUser.isVerified) {
      return res.status(400).json({
        success: false,
        message: 'User already exists.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const { otp, otpHash, otpExpires, now } = createOtpPayload();

    // Unverified account exists: update details & issue a fresh OTP
    if (existingUser && !existingUser.isVerified) {
      existingUser.name = trimmedName;
      existingUser.passwordHash = passwordHash;
      existingUser.otpHash = otpHash;
      existingUser.otpExpires = otpExpires;
      existingUser.otpLastSentAt = now;
      await existingUser.save();

      const delivery = await deliverOtpWithFallback(
        existingUser.email,
        existingUser.name,
        otp
      );

      return res.status(200).json({
        success: true,
        requiresVerification: true,
        email: existingUser.email,
        emailSent: delivery.emailSent,
        message: delivery.notice || 'OTP sent to your email.',
      });
    }

    // Create new unverified user
    const user = await User.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
      isVerified: false,
      otpHash,
      otpExpires,
      otpLastSentAt: now,
    });

    const delivery = await deliverOtpWithFallback(user.email, user.name, otp);

    return res.status(201).json({
      success: true,
      requiresVerification: true,
      email: user.email,
      emailSent: delivery.emailSent,
      message: delivery.notice || 'OTP sent to your email.',
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

/**
 * @desc    Verify 6-digit Email OTP and issue JWT for auto-login
 * @route   POST /api/auth/verify-otp
 * @access  Public
 */
const verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email and 6-digit OTP are required.',
      });
    }

    const cleanOtp = String(otp).trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({
        success: false,
        message: 'OTP must be a valid 6-digit code.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP.',
      });
    }

    if (!user.otpHash || !user.otpExpires || user.otpExpires.getTime() <= Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'OTP has expired or is unavailable. Please request a new one.',
      });
    }

    const inputHash = hashOtp(cleanOtp);
    if (inputHash !== user.otpHash) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP. Please check the code and try again.',
      });
    }

    user.isVerified = true;
    user.otpHash = null;
    user.otpExpires = null;
    await user.save();

    const token = generateToken(user._id, user.email);

    return res.status(200).json({
      success: true,
      message: 'Email verified successfully.',
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          isVerified: user.isVerified,
          createdAt: user.createdAt,
        },
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Resend 6-digit Email OTP with 60-second cooldown
 * @route   POST /api/auth/resend-otp
 * @access  Public
 */
const resendOtp = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email address is required.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with this email address.',
      });
    }

    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: 'This email is already verified. Please sign in.',
      });
    }

    if (user.otpLastSentAt) {
      const elapsedMs = Date.now() - user.otpLastSentAt.getTime();
      if (elapsedMs < OTP_RESEND_COOLDOWN_MS) {
        const remainingSeconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000);
        return res.status(429).json({
          success: false,
          retryAfterSeconds: remainingSeconds,
          message: `Please wait ${remainingSeconds} seconds before requesting a new OTP.`,
        });
      }
    }

    const { otp, otpHash, otpExpires, now } = createOtpPayload();
    user.otpHash = otpHash;
    user.otpExpires = otpExpires;
    user.otpLastSentAt = now;
    await user.save();

    const delivery = await deliverOtpWithFallback(user.email, user.name, otp);

    return res.status(200).json({
      success: true,
      email: user.email,
      emailSent: delivery.emailSent,
      message: delivery.notice || 'A new OTP has been sent to your email.',
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

/**
 * @desc    Authenticate verified user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        requiresVerification: true,
        email: user.email,
        message: 'Please verify your email address to continue.',
      });
    }

    const token = generateToken(user._id, user.email);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          isVerified: user.isVerified,
          createdAt: user.createdAt,
        },
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  verifyOtp,
  resendOtp,
  login,
};
