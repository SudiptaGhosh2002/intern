import { body, param, query, validationResult } from 'express-validator';
import User from '../models/User.js';

// Common validation rules
const commonValidators = {
  name: body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),

  email: body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail()
    .custom(async (email, { req }) => {
      const user = await User.findOne({ email });
      if (user && (!req.params.id || user._id.toString() !== req.params.id)) {
        throw new Error('Email is already in use');
      }
      return true;
    }),

  password: body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),

  confirmPassword: body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),

  role: body('role')
    .optional()
    .isIn(['admin', 'student']).withMessage('Role must be either admin or student'),

  course: body('course')
    .trim()
    .notEmpty().withMessage('Course is required')
    .isIn(['MERN Bootcamp', 'Web Development', 'Data Science', 'UX/UI Design'])
    .withMessage('Please select a valid course')
};

// Validation result middleware
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => ({
      field: error.param,
      message: error.msg
    }));
    
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errorMessages
    });
  }
  next();
};

// Validation chains for specific routes
const authValidators = {
  register: [
    commonValidators.name,
    commonValidators.email,
    commonValidators.password,
    commonValidators.confirmPassword,
    commonValidators.role,
    validate
  ],

  login: [
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required')
      .isEmail().withMessage('Please provide a valid email'),
    body('password')
      .notEmpty().withMessage('Password is required'),
    validate
  ],

  verifyEmail: [
    param('token')
      .notEmpty().withMessage('Verification token is required'),
    validate
  ],

  forgotPassword: [
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required')
      .isEmail().withMessage('Please provide a valid email'),
    validate
  ],

  resetPassword: [
    param('resettoken')
      .notEmpty().withMessage('Reset token is required'),
    commonValidators.password,
    commonValidators.confirmPassword,
    validate
  ],

  changePassword: [
    body('currentPassword')
      .notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .notEmpty().withMessage('New password is required')
      .isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
    body('confirmPassword')
      .custom((value, { req }) => {
        if (value !== req.body.newPassword) {
          throw new Error('Passwords do not match');
        }
        return true;
      }),
    validate
  ]
};

const studentValidators = {
  createStudent: [
    commonValidators.name,
    commonValidators.email,
    commonValidators.course,
    validate
  ],

  updateStudent: [
    param('id')
      .isMongoId().withMessage('Invalid ID format'),
    body('name').optional().trim().isLength({ min: 2, max: 50 }),
    body('email').optional().isEmail().normalizeEmail(),
    body('course').optional().isIn(['MERN Bootcamp', 'Web Development', 'Data Science', 'UX/UI Design']),
    validate
  ],

  getStudents: [
    query('page')
      .optional()
      .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    validate
  ],

  getStudent: [
    param('id')
      .isMongoId().withMessage('Invalid ID format'),
    validate
  ]
};

const userValidators = {
  updateDetails: [
    body('name').optional().trim().isLength({ min: 2, max: 50 }),
    body('email').optional().isEmail().normalizeEmail(),
    validate
  ],

  updateUserRole: [
    param('id')
      .isMongoId().withMessage('Invalid ID format'),
    body('role')
      .notEmpty().withMessage('Role is required')
      .isIn(['admin', 'student']).withMessage('Role must be either admin or student'),
    validate
  ],

  getUsers: [
    query('page')
      .optional()
      .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    validate
  ],

  getUser: [
    param('id')
      .isMongoId().withMessage('Invalid ID format'),
    validate
  ]
};

// Sanitization middleware
const sanitizeInput = (req, res, next) => {
  // Sanitize string fields
  if (req.body.name) req.body.name = req.body.name.trim();
  if (req.body.email) req.body.email = req.body.email.trim().toLowerCase();
  if (req.body.course) req.body.course = req.body.course.trim();
  
  next();
};

export {
  commonValidators,
  authValidators,
  studentValidators,
  userValidators,
  validate,
  sanitizeInput
};