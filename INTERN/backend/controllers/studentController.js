import Student from '../models/Student.js';
import User from '../models/User.js';
import { sendEmail } from '../utils/emailService.js';

// @desc    Get all students (Admin only)
// @route   GET /api/students
// @access  Private/Admin
export const getStudents = async (req, res) => {
  try {
    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await Student.countDocuments();

    // Build query
    let query = Student.find().populate('user', 'name email role');

    // Filter by course
    if (req.query.course) {
      query = query.where('course').equals(req.query.course);
    }

    // Search by name or email
    if (req.query.search) {
      query = query.or([
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } }
      ]);
    }

    // Filter by enrollment date range
    if (req.query.startDate || req.query.endDate) {
      const dateFilter = {};
      if (req.query.startDate) {
        dateFilter.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        dateFilter.$lte = new Date(req.query.endDate);
      }
      query = query.where('enrollmentDate', dateFilter);
    }

    // Sort
    const sortBy = req.query.sort || '-createdAt';
    query = query.sort(sortBy);

    // Pagination
    query = query.skip(startIndex).limit(limit);

    const students = await query;

    // Get statistics for admin
    const stats = await Student.aggregate([
      {
        $group: {
          _id: '$course',
          count: { $sum: 1 },
          avgEnrollmentAge: {
            $avg: {
              $subtract: [new Date(), '$enrollmentDate']
            }
          }
        }
      },
      {
        $project: {
          course: '$_id',
          count: 1,
          avgEnrollmentAge: {
            $divide: ['$avgEnrollmentAge', 1000 * 60 * 60 * 24] // Convert to days
          }
        }
      }
    ]);

    // Pagination result
    const pagination = {};
    if (endIndex < total) {
      pagination.next = {
        page: page + 1,
        limit
      };
    }
    if (startIndex > 0) {
      pagination.prev = {
        page: page - 1,
        limit
      };
    }

    res.status(200).json({
      success: true,
      count: students.length,
      total,
      pagination,
      stats,
      data: students
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Get single student
// @route   GET /api/students/:id
// @access  Private
export const getStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('user', 'name email role isVerified')
      .populate('createdBy', 'name email');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Check if user is authorized
    if (req.user.role !== 'admin' && student.user._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this student'
      });
    }

    // Get related statistics
    const courseStats = await Student.aggregate([
      { $match: { course: student.course } },
      {
        $group: {
          _id: null,
          totalInCourse: { $sum: 1 },
          averageEnrollmentDays: {
            $avg: {
              $divide: [
                { $subtract: [new Date(), '$enrollmentDate'] },
                1000 * 60 * 60 * 24
              ]
            }
          }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        ...student.toObject(),
        statistics: courseStats[0] || { totalInCourse: 0, averageEnrollmentDays: 0 }
      }
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Create student
// @route   POST /api/students
// @access  Private/Admin
export const createStudent = async (req, res) => {
  try {
    // Check if user already has a student profile
    const existingStudent = await Student.findOne({ user: req.body.user || req.user.id });
    if (existingStudent && req.user.role === 'student') {
      return res.status(400).json({
        success: false,
        message: 'You already have a student profile'
      });
    }

    // Create student
    const studentData = {
      ...req.body,
      user: req.body.user || req.user.id,
      createdBy: req.user.id
    };

    const student = await Student.create(studentData);

    // If student is creating their own profile, send welcome email
    if (req.user.role === 'student') {
      const user = await User.findById(req.user.id);
      await sendEmail({
        type: 'welcome',
        email: user.email,
        name: user.name,
        subject: 'Welcome to Student Dashboard'
      });
    }

    res.status(201).json({
      success: true,
      data: student
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Update student
// @route   PUT /api/students/:id
// @access  Private
export const updateStudent = async (req, res) => {
  try {
    let student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Check authorization
    if (req.user.role !== 'admin' && student.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this student'
      });
    }

    // If admin is updating email, update user email as well
    if (req.user.role === 'admin' && req.body.email && req.body.email !== student.email) {
      await User.findByIdAndUpdate(
        student.user,
        { email: req.body.email },
        { new: true, runValidators: true }
      );
    }

    student = await Student.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('user', 'name email');

    res.status(200).json({
      success: true,
      data: student
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Delete student
// @route   DELETE /api/students/:id
// @access  Private/Admin
export const deleteStudent = async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Don't allow students to delete their own profile if they're not admin
    if (req.user.role === 'student' && student.user.toString() === req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Contact admin to delete your profile'
      });
    }

    await student.remove();

    res.status(200).json({
      success: true,
      message: 'Student deleted successfully',
      data: {}
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Get current user's student profile
// @route   GET /api/students/profile/me
// @access  Private
export const getMyProfile = async (req, res) => {
  try {
    const student = await Student.findOne({ user: req.user.id })
      .populate('user', 'name email role isVerified createdAt');

    if (!student) {
      // Create default student profile if doesn't exist
      const user = await User.findById(req.user.id);
      const newStudent = await Student.create({
        name: user.name,
        email: user.email,
        course: 'MERN Bootcamp',
        user: user._id,
        createdBy: user._id
      });

      return res.status(200).json({
        success: true,
        message: 'Default student profile created',
        data: newStudent
      });
    }

    // Get performance metrics
    const enrollmentDays = Math.floor(
      (new Date() - student.enrollmentDate) / (1000 * 60 * 60 * 24)
    );

    const courseMates = await Student.countDocuments({
      course: student.course,
      _id: { $ne: student._id }
    });

    res.status(200).json({
      success: true,
      data: {
        ...student.toObject(),
        metrics: {
          enrollmentDays,
          courseMates,
          progressPercentage: Math.min(enrollmentDays * 2, 100) // Mock progress
        }
      }
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Bulk create students
// @route   POST /api/students/bulk
// @access  Private/Admin
export const bulkCreateStudents = async (req, res) => {
  try {
    const { students } = req.body;

    if (!Array.isArray(students) || students.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an array of students'
      });
    }

    // Validate each student
    const validatedStudents = [];
    for (const student of students) {
      // Check if user exists
      const user = await User.findOne({ email: student.email });
      if (user) {
        student.user = user._id;
        student.createdBy = req.user.id;
        validatedStudents.push(student);
      } else {
        // Create user first
        const newUser = await User.create({
          name: student.name,
          email: student.email,
          password: 'TempPassword123!', // Temporary password
          role: 'student',
          isVerified: true
        });

        student.user = newUser._id;
        student.createdBy = req.user.id;
        validatedStudents.push(student);
      }
    }

    const createdStudents = await Student.insertMany(validatedStudents);

    res.status(201).json({
      success: true,
      count: createdStudents.length,
      data: createdStudents
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Export students to CSV
// @route   GET /api/students/export
// @access  Private/Admin
export const exportStudents = async (req, res) => {
  try {
    const students = await Student.find()
      .populate('user', 'name email role')
      .select('name email course enrollmentDate');

    // Convert to CSV
    const csvHeaders = ['Name', 'Email', 'Course', 'Enrollment Date', 'Status'];
    const csvRows = students.map(student => [
      student.name,
      student.email,
      student.course,
      student.enrollmentDate.toISOString().split('T')[0],
      'Active'
    ]);

    const csvContent = [
      csvHeaders.join(','),
      ...csvRows.map(row => row.join(','))
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=students.csv');
    res.send(csvContent);
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};