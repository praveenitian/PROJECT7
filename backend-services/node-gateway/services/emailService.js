const axios = require('axios');
const nodemailer = require('nodemailer');

/**
 * Build the HTML email template for Career Copilot / Resume Analyser OTP verification.
 * @param {string} safeName
 * @param {string} otp
 * @returns {string}
 */
const buildOtpHtml = (safeName, otp) => `
  <div style="font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
    <div style="max-width: 480px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden;">
      <div style="background-color: #18181b; padding: 24px 28px; text-align: center;">
        <h1 style="margin: 0; font-size: 20px; font-weight: 700; color: #ffffff; letter-spacing: -0.01em;">
          Resume Analyser
        </h1>
        <p style="margin: 6px 0 0; font-size: 13px; color: #a1a1aa;">
          Email Verification
        </p>
      </div>
      <div style="padding: 28px;">
        <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.5; color: #334155;">
          Hi <strong>${safeName}</strong>,
        </p>
        <p style="margin: 0 0 22px; font-size: 14px; line-height: 1.6; color: #475569;">
          Use the 6-digit verification code below to verify your email address and activate your Resume Analyser account:
        </p>
        <div style="background-color: #f4f4f5; border: 1px dashed #d4d4d8; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 22px;">
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 32px; font-weight: 700; letter-spacing: 0.3em; color: #0f766e;">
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

/**
 * Create a Nodemailer transporter configured for Gmail SMTP (port 587 STARTTLS).
 * Note: Free cloud hosts like Render block outbound SMTP ports (25/465/587).
 * Use BREVO_API_KEY or RESEND_API_KEY for HTTPS email delivery in production.
 * @returns {import('nodemailer').Transporter}
 */
const createTransporter = () => {
  const emailUser = process.env.EMAIL_USER?.trim();
  const emailPass = process.env.EMAIL_PASS?.replace(/\s+/g, '');

  if (!emailUser || emailUser === 'your_gmail_address@gmail.com' || !emailPass) {
    const err = new Error(
      'Email service is not configured. Please set BREVO_API_KEY, RESEND_API_KEY, or EMAIL_USER/EMAIL_PASS.'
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
 * Send a 6-digit Email OTP verification message.
 * Prioritizes HTTPS APIs (Brevo / Resend) so it works on Render Free Tier where SMTP is blocked.
 *
 * @param {string} toEmail - Recipient email address
 * @param {string} userName - Recipient display name
 * @param {string} otp - 6-digit verification code
 * @returns {Promise<void>}
 */
const sendOtpEmail = async (toEmail, userName, otp) => {
  const safeName = userName || 'there';
  const subject = 'Verify your Resume Analyser account (6-digit OTP)';
  const textContent = `Hi ${safeName},\n\nYour Resume Analyser verification code is: ${otp}\n\nThis code expires in 10 minutes.\n`;
  const htmlContent = buildOtpHtml(safeName, otp);
  const senderEmail = process.env.EMAIL_USER?.trim() || 'onboarding@resend.dev';

  // 1. Brevo HTTPS API (works on Render Free Tier, supports Gmail sender)
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  if (brevoKey) {
    await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: { name: 'Resume Analyser', email: senderEmail },
        to: [{ email: toEmail, name: safeName }],
        subject,
        htmlContent,
        textContent,
      },
      {
        timeout: 15000,
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
        },
      }
    );
    return;
  }

  // 2. Resend HTTPS API (works on Render Free Tier)
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    await axios.post(
      'https://api.resend.com/emails',
      {
        from: process.env.RESEND_FROM || 'Resume Analyser <onboarding@resend.dev>',
        to: [toEmail],
        subject,
        html: htmlContent,
        text: textContent,
      },
      {
        timeout: 15000,
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
      }
    );
    return;
  }

  // 3. Fallback to Gmail SMTP (for local dev or hosts allowing outbound port 587)
  const transporter = createTransporter();
  await transporter.sendMail({
    from: `"Resume Analyser" <${process.env.EMAIL_USER.trim()}>`,
    to: toEmail,
    subject,
    text: textContent,
    html: htmlContent,
  });
};

module.exports = {
  sendOtpEmail,
};
