const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const prisma = require('../config/db');
const { generateToken } = require('../utils/jwt.utils');
// const { sendVerificationEmail } = require('../utils/emailService');
const { sendVerificationEmail } = require('../utils/resendService');

// @desc    Register a new applicant user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { email, password, firstName, lastName, role } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ message: 'Please add all fields' });
    }

    // Check if user exists
    const userExists = await prisma.user.findUnique({ where: { email } });
    if (userExists) {
      if (!userExists.isEmailVerified) {
        // Generate new token and resend email automatically
        const verificationToken = crypto.randomBytes(32).toString('hex');
        await prisma.user.update({
          where: { email },
          data: { verificationToken }
        });
        
        const origin = req.headers.origin || process.env.FRONTEND_URL;
        await sendVerificationEmail(email, verificationToken, origin);

        return res.status(201).json({ 
          message: 'Verification email resent automatically. Please check your inbox.' 
        });
      }
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Public registration is APPLICANT only
    const userRole = 'APPLICANT';

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // Create user and empty profile
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        plainPassword: password,
        role: userRole,
        isEmailVerified: false,
        verificationToken,
        profile: {
          create: {
            firstName,
            lastName
          }
        }
      },
    });

    if (user) {
      const origin = req.headers.origin || process.env.FRONTEND_URL;
      await sendVerificationEmail(user.email, verificationToken, origin);
      res.status(201).json({
        message: 'Registration successful! Please check your email to verify your account.'
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check for user email
    const user = await prisma.user.findUnique({ where: { email } });

    if (user && (await bcrypt.compare(password, user.password))) {
      if (!user.isActive) {
         return res.status(403).json({ message: 'Account is deactivated' });
      }
      if (!user.isEmailVerified) {
         return res.status(403).json({ message: 'Please verify your email before logging in. Check your inbox.' });
      }

      res.json({
        id: user.id,
        email: user.email,
        role: user.role,
        token: generateToken(user.id, user.role),
      });
    } else {
      res.status(401).json({ message: 'Invalid credentials' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, role: true, isActive: true },
    });
    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Verify user email
// @route   GET /api/auth/verify-email
// @access  Public
const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({ message: 'Invalid or missing token' });
    }

    const user = await prisma.user.findFirst({
      where: { verificationToken: token }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid token' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        verificationToken: null,
      }
    });

    res.status(200).json({ message: 'Email successfully verified' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Resend verification email
// @route   POST /api/auth/resend-verification
// @access  Public
const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      return res.status(400).json({ message: 'User not found' });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ message: 'Email is already verified' });
    }

    // Generate new token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    await prisma.user.update({
      where: { email },
      data: { verificationToken }
    });

    const origin = req.headers.origin || process.env.FRONTEND_URL;
    await sendVerificationEmail(email, verificationToken, origin);

    res.status(200).json({ message: 'Verification email resent successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  verifyEmail,
  resendVerification,
};
