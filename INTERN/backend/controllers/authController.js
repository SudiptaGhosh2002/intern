import User from '../models/User.js';
import Student from '../models/Student.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d'
  });
};

// Helper function to send token response
const sendTokenResponse = (user, statusCode, res, customMessage = null) => {
  const token = generateToken(user._id);

  const response = {
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };

  if (customMessage) {
    response.message = customMessage;
  }

  res.status(statusCode).json(response);
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res) => {
  try {
    console.log('=== REGISTRATION REQUEST ===');
    console.log('Request body:', req.body);
    console.log('Request headers:', req.headers);
    
    const { name, email, password, role, course, registrationDate } = req.body;
  console.log('Received data:', {
      name, email, 
      passwordLength: password?.length,
      role, course, registrationDate
    });
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User already exists with this email'
      });
    }

    // Validate student-specific fields
    if (role === 'student') {
      if (!course) {
        return res.status(400).json({
          success: false,
          message: 'Course is required for student registration'
        });
      }
      
      // Validate course from enum
      const validCourses = ['MERN Bootcamp', 'Web Development', 'Data Science', 'UX/UI Design', 'Computer Science', 'Engineering', 'Business Administration', 'Medicine', 'Law', 'Arts & Humanities', 'Other'];
      
      if (!validCourses.includes(course)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid course selection'
        });
      }
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'student'
    });

    let studentProfile = null;
    
    // If user is a student, create a student profile
    if (user.role === 'student') {
      studentProfile = await Student.create({
        name: user.name,
        email: user.email,
        course: course,
        enrollmentDate: registrationDate || new Date(),
        registrationDate: registrationDate || new Date(),
        user: user._id,
        createdBy: user._id
      });
      
      // Link student profile to user
      user.studentProfile = studentProfile._id;
      await user.save();
    }

    // Auto-verify email (for development - remove in production)
    user.isVerified = true;
    await user.save();

    // Prepare response with user and student data
    const response = {
      success: true,
      token: generateToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified
      }
    };

    // Include student profile data if applicable
    if (studentProfile) {
      response.user.studentProfile = {
        id: studentProfile._id,
        course: studentProfile.course,
        enrollmentDate: studentProfile.enrollmentDate,
        registrationDate: studentProfile.registrationDate
      };
    }

    res.status(201).json(response);
    
  } catch (err) {
    console.error('Registration error:', err);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an email and password'
      });
    }

    // Check for user
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check password
    const isMatch = await user.matchPassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Populate student profile if user is a student
    if (user.role === 'student' && user.studentProfile) {
      await user.populate('studentProfile');
    }

    const token = generateToken(user._id);

    const response = {
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified
      }
    };

    // Include student profile data if available
    if (user.studentProfile) {
      response.user.studentProfile = {
        id: user.studentProfile._id,
        course: user.studentProfile.course,
        enrollmentDate: user.studentProfile.enrollmentDate,
        registrationDate: user.studentProfile.registrationDate
      };
    }

    res.status(200).json(response);
    
  } catch (err) {
    console.error('Login error:', err);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Verify email
// @route   GET /api/auth/verify-email/:token
// @access  Public
export const verifyEmail = async (req, res) => {
  try {
    const user = await User.findOne({
      verificationToken: req.params.token,
      verificationExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification token'
      });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationExpire = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Email verified successfully'
    });
  } catch (err) {
    console.error('Email verification error:', err);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Forgot password
// @route   POST /api/auth/forgotpassword
// @access  Public
export const forgotPassword = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });

    if (!user) {
      // For security, don't reveal if user exists
      return res.status(200).json({
        success: true,
        message: 'If a user exists with this email, a reset link will be sent'
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(20).toString('hex');
    
    // Hash token before saving to database
    const hashedToken = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    // TODO: Send email with reset token
    // For now, return token in development
    if (process.env.NODE_ENV === 'development') {
      return res.status(200).json({
        success: true,
        message: 'Password reset email sent',
        resetToken: resetToken // Remove in production
      });
    }

    res.status(200).json({
      success: true,
      message: 'Password reset email sent'
    });
    
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Reset password
// @route   PUT /api/auth/resetpassword/:resettoken
// @access  Public
export const resetPassword = async (req, res) => {
  try {
    // Hash the token to compare with stored hash
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.resettoken)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token'
      });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    sendTokenResponse(user, 200, res, 'Password reset successful');
    
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Change password
// @route   PUT /api/auth/changepassword
// @access  Private
export const changePassword = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('+password');

    // Check current password
    const isMatch = await user.matchPassword(req.body.currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    user.password = req.body.newPassword;
    await user.save();

    sendTokenResponse(user, 200, res, 'Password changed successfully');
    
  } catch (err) {
    console.error('Change password error:', err);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Logout user
// @route   GET /api/auth/logout
// @access  Private
export const logout = async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
};

// @desc    Get current user with profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select('-password')
      .populate({
        path: 'studentProfile',
        select: 'course enrollmentDate registrationDate'
      });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: user
    });
    
  } catch (err) {
    console.error('Get me error:', err);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Get user by ID (for admin)
// @route   GET /api/auth/user/:id
// @access  Private/Admin
export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate({
        path: 'studentProfile',
        select: 'course enrollmentDate registrationDate'
      });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: user
    });
    
  } catch (err) {
    console.error('Get user by ID error:', err);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/updateprofile
// @access  Private
export const updateProfile = async (req, res) => {
  try {
    const { name, course } = req.body;
    const userId = req.user.id;

    // Update user name
    const user = await User.findById(userId);
    if (name) user.name = name;
    await user.save();

    // If user is a student and course is provided, update student profile
    if (user.role === 'student' && course) {
      await Student.findOneAndUpdate(
        { user: userId },
        { 
          name: user.name,
          course: course,
          updatedAt: new Date()
        },
        { new: true }
      );
    }

    // Get updated user with populated profile
    const updatedUser = await User.findById(userId)
      .select('-password')
      .populate({
        path: 'studentProfile',
        select: 'course enrollmentDate registrationDate'
      });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: updatedUser
    });
    
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};