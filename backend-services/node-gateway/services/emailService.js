const nodemailer = require('nodemailer');

/**
 * Create a Nodemailer transporter configured for Gmail SMTP.
 * @returns {import('nodemailer').Transporter}
 */
const createTransporter = () => {
  const emailUser = process.env.EMAIL_USER?.trim();
  const emailPass = process.env.EMAIL_PASS?.replace(/\s+/g, '');

  if (!emailUser || emailUser === 'your_gmail_address@gmail.com' || !emailPass) {
    const err = new Error(
      'Email service is not configured. Please set EMAIL_USER and EMAIL_PASS in .env.'
    );
    err.statusCode = 500;
    throw err;
  }

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    requireTLS: true,
    auth: {
      user: emailUser,
      pass: emailPass,
    },
    tls: {
      rejectUnauthorized: process.env.NODE_ENV === 'production',
    },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });
};

/**
 * Send a 6-digit Email OTP verification message branded for Career Copilot AI.
 *
 * @param {string} toEmail - Recipient email address
 * @param {string} userName - Recipient display name
 * @param {string} otp - 6-digit verification code
 * @returns {Promise<void>}
 */
const sendOtpEmail = async (toEmail, userName, otp) => {
  const transporter = createTransporter();
  const safeName = userName || 'there';

  const htmlContent = `
    <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
      <div style="max-width: 480px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
        <div style="background-color: #4f46e5; padding: 24px 28px; text-align: center;">
          <h1 style="margin: 0; font-size: 20px; font-weight: 700; color: #ffffff; letter-spacing: -0.01em;">
            Career Copilot AI
          </h1>
          <p style="margin: 6px 0 0; font-size: 13px; color: #e0e7ff;">
            Email Verification
          </p>
        </div>
        <div style="padding: 28px;">
          <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.5; color: #334155;">
            Hi <strong>${safeName}</strong>,
          </p>
          <p style="margin: 0 0 22px; font-size: 14px; line-height: 1.6; color: #475569;">
            Use the 6-digit verification code below to verify your email address and activate your Career Copilot AI account:
          </p>
          <div style="background-color: #f1f5f9; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 22px;">
            <span style="font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 32px; font-weight: 700; letter-spacing: 0.3em; color: #4f46e5;">
              ${otp}
            </span>
          </div>
          <p style="margin: 0 0 10px; font-size: 13px; color: #64748b;">
            This code will expire in <strong>10 minutes</strong>.
          </p>
          <p style="margin: 0; font-size: 12px; color: #94a3b8;">
            If you did not request this verification code, you can safely ignore this email.
          </p>
        </div>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"Career Copilot AI" <${process.env.EMAIL_USER.trim()}>`,
    to: toEmail,
    subject: 'Verify your Career Copilot AI account (6-digit OTP)',
    text: `Hi ${safeName},\n\nYour Career Copilot AI verification code is: ${otp}\n\nThis code expires in 10 minutes.\n`,
    html: htmlContent,
  });
};

module.exports = {
  sendOtpEmail,
};
