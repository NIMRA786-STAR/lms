const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// ═══════════════════════════════════════════════════════════
// EMAIL TRANSPORTER — Lazy init, production-safe
// - Gmail App Password (EMAIL_USER + EMAIL_PASS) → real emails
// - Dev without creds → Ethereal preview URL
// - Prod without creds → throw (fail loud)
// ═══════════════════════════════════════════════════════════
let transporter = null;
let usingEthereal = false;

const getTransporter = async () => {
  if (transporter) return transporter;

  const hasRealCreds =
    process.env.EMAIL_USER &&
    process.env.EMAIL_PASS;

  if (hasRealCreds) {
    transporter = nodemailer.createTransport({
  service: 'gmail', 
  auth: {
    user: process.env.EMAIL_USER, 
    pass: process.env.EMAIL_PASS,
  },
  connectionTimeout: 15000, 
  greetingTimeout: 15000,
  socketTimeout: 15000,
});
    console.log(`📧 EmailService: using Gmail SMTP → ${process.env.EMAIL_USER}`);
    return transporter;
  }

  // Production: never silently fallback
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'EMAIL_USER and EMAIL_PASS must be set in production. Ethereal fallback is not allowed.'
    );
  }

  // Dev fallback: Ethereal (real emails nahi, but preview URL milta hai)
  const testAccount = await nodemailer.createTestAccount();
  transporter = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
  usingEthereal = true;
  console.log('📧 EmailService: using Ethereal (test) — no real emails');
  console.log('   Ethereal user:', testAccount.user);
  return transporter;
};

// ═══════════════════════════════════════════════════════════
// HTML-escape helper — XSS-safe interpolation
// ═══════════════════════════════════════════════════════════
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );

// ─── POST /api/auth/register ───
const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email',
      });
    }

    // Extra safety: role already validated by Zod
    const safeRole = ['student', 'instructor'].includes(role) ? role : 'student';

    const user = await User.create({ name, email, password, role: safeRole });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── POST /api/auth/login ───
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const normalizedEmail = email?.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (user && (await user.comparePassword(password))) {
      res.json({
        success: true,
        message: 'Login successful',
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          token: generateToken(user._id),
        },
      });
    } else {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }
  } catch (error) {
    console.error('💥 Login error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── GET /api/auth/me ───
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ─── POST /api/auth/forgot-password ───
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const normalizedEmail = email?.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    // Same response whether user exists or not (security — no enumeration)
    if (!user) {
      return res.json({
        success: true,
        message: 'If an account exists, a reset link has been sent.',
      });
    }

    // Generate raw token, store hashed (DB leak me token safe rahega)
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/login?resetToken=${resetToken}`;

    // ✅ Send via Gmail (or Ethereal fallback in dev)
    const tx = await getTransporter();

    const info = await tx.sendMail({
      from: `"LMS Support" <${process.env.EMAIL_USER || 'no-reply@lms.local'}>`,
      to: user.email,
      subject: 'Password Reset Request',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
          <div style="background: linear-gradient(135deg, #667eea, #764ba2); padding: 32px; border-radius: 16px 16px 0 0; text-align: center; color: white;">
            <h1 style="margin: 0; font-size: 24px;">🔐 Password Reset</h1>
          </div>
          <div style="background: #ffffff; padding: 32px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 16px 16px;">
            <p>Hi <strong>${esc(user.name)}</strong>,</p>
            <p>You requested to reset your password for your LMS account.</p>
            <p>Click the button below to reset it:</p>
            <div style="text-align: center; margin: 32px 0;">
              <a href="${resetUrl}" style="display: inline-block; background: linear-gradient(135deg, #667eea, #764ba2); color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: bold;">
                Reset Password
              </a>
            </div>
            <p style="color: #718096; font-size: 14px;">
              This link is valid for <strong>1 hour</strong>. If you didn't request this, please ignore this email.
            </p>
          </div>
        </div>
      `,
    });

    // ✅ Ethereal preview URL log karein (dev only)
    if (usingEthereal) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      if (previewUrl) {
        console.log('🔗 Email Preview:', previewUrl);
      }
    }

    console.log(`📧 Reset email sent → ${user.email}`);

    res.json({
      success: true,
      message: 'Reset link sent to your email.',
      // Dev helper — only when using Ethereal
      ...(usingEthereal && {
        previewUrl: nodemailer.getTestMessageUrl(info),
      }),
    });
  } catch (err) {
    console.error('❌ forgotPassword error:', err.message);
    res.status(500).json({
      success: false,
      message: 'Failed to send reset email. Try again later.',
      // Dev only — show actual error to help debugging
      ...(process.env.NODE_ENV !== 'production' && { debug: err.message }),
    });
  }
};

// ─── POST /api/auth/reset-password/:token ───
const resetPassword = async (req, res) => {
  try {
    const hashed = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired token',
      });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Password reset successful. Please login.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  forgotPassword,
  resetPassword,
};