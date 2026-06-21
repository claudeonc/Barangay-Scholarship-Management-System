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
    let { email, password, firstName, lastName, role } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ message: 'Please add all fields' });
    }

    // Email Normalization
    email = email.toLowerCase().trim();

    // Name Validation: 2-60 chars, letters, hyphens, apostrophes only
    const nameRegex = /^[A-Za-z\s\-']{2,60}$/;
    if (!nameRegex.test(firstName)) {
      return res.status(400).json({ message: 'First name must be 2-60 characters and contain only letters, hyphens, or apostrophes.' });
    }
    if (!nameRegex.test(lastName)) {
      return res.status(400).json({ message: 'Last name must be 2-60 characters and contain only letters, hyphens, or apostrophes.' });
    }

    // Password Validation: Min 8, 1 uppercase, 1 lowercase, 1 digit, 1 special char
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({ 
        message: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character.' 
      });
    }

    // Check if user exists (case-insensitive)
    const userExists = await prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: 'insensitive'
        }
      }
    });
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
    let { email, password } = req.body;
    
    if (email) {
      email = email.toLowerCase().trim();
    }

    // Check for user email (case-insensitive)
    const user = await prisma.user.findFirst({ 
      where: { 
        email: {
          equals: email,
          mode: 'insensitive'
        }
      } 
    });

    if (user && (await bcrypt.compare(password, user.password))) {
      if (!user.isActive) {
         return res.status(403).json({ message: 'Account is deactivated' });
      }
      if (!user.isEmailVerified) {
         return res.status(403).json({ message: 'Please verify your email before logging in.' });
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
    let { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }
    email = email.toLowerCase().trim();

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
