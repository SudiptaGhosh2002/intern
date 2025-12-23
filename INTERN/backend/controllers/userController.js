import User from '../models/User.js';
import Student from '../models/Student.js';

// @desc    Get current logged in user
// @route   GET /api/users/me
// @access  Private
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Update user details
// @route   PUT /api/users/me
// @access  Private
export const updateDetails = async (req, res) => {
  try {
    const { name, email, course, enrollmentDate } = req.body;

    // Fields to update in User model
    const userFieldsToUpdate = {};
    if (name) userFieldsToUpdate.name = name;
    if (email) userFieldsToUpdate.email = email;

    // Update User model if there are fields to update
    if (Object.keys(userFieldsToUpdate).length > 0) {
      await User.findByIdAndUpdate(req.user.id, userFieldsToUpdate, {
        new: true,
        runValidators: true
      });
    }

    // Fields to update in Student model
    const studentFieldsToUpdate = {};
    if (name) studentFieldsToUpdate.name = name;
    if (email) studentFieldsToUpdate.email = email;
    if (course) studentFieldsToUpdate.course = course;
    if (enrollmentDate) studentFieldsToUpdate.enrollmentDate = enrollmentDate;

    // Update Student model if the user is a student and there are fields to update
    if (req.user.role === 'student' && Object.keys(studentFieldsToUpdate).length > 0) {
      await Student.findOneAndUpdate(
        { user: req.user.id },
        studentFieldsToUpdate,
        { new: true, runValidators: true }
      );
    }
    
    // Fetch the updated user to return
    const updatedUser = await User.findById(req.user.id).select('-password');

    res.status(200).json({
      success: true,
      data: updatedUser
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private/Admin
export const getUsers = async (req, res) => {
  try {
    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await User.countDocuments();

    // Query
    let query = User.find().select('-password');
    
    // Filter by role if provided
    if (req.query.role) {
      query = query.where('role').equals(req.query.role);
    }
    
    // Filter by verification status if provided
    if (req.query.isVerified !== undefined) {
      query = query.where('isVerified').equals(req.query.isVerified === 'true');
    }
    
    // Search by name or email
    if (req.query.search) {
      query = query.or([
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } }
      ]);
    }
    
    // Sort
    if (req.query.sort) {
      const sortBy = req.query.sort.split(',').join(' ');
      query = query.sort(sortBy);
    } else {
      query = query.sort('-createdAt');
    }
    
    // Pagination
    query = query.skip(startIndex).limit(limit);
    
    const users = await query;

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
      count: users.length,
      pagination,
      data: users
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Get single user (Admin only)
// @route   GET /api/users/:id
// @access  Private/Admin
export const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get associated student profile if exists
    const student = await Student.findOne({ user: user._id });

    res.status(200).json({
      success: true,
      data: {
        ...user._doc,
        studentProfile: student || null
      }
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Update user role (Admin only)
// @route   PUT /api/users/:id/role
// @access  Private/Admin
export const updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!['admin', 'student'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid role (admin or student)'
      });
    }

    // Prevent changing own role
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own role'
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      {
        new: true,
        runValidators: true
      }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // If changing from admin to student, ensure they have a student profile
    if (role === 'student') {
      let student = await Student.findOne({ user: user._id });
      if (!student) {
        student = await Student.create({
          name: user.name,
          email: user.email,
          course: 'MERN Bootcamp',
          user: user._id
        });
      }
    }

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Delete user (Admin only)
// @route   DELETE /api/users/:id
// @access  Private/Admin
export const deleteUser = async (req, res) => {
  try {
    // Prevent deleting self
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Delete associated student profile if exists
    await Student.findOneAndDelete({ user: user._id });

    // Delete user
    await user.remove();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};

// @desc    Get user statistics (Admin only)
// @route   GET /api/users/stats
// @access  Private/Admin
export const getUserStats = async (req, res) => {
  try {
    const stats = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
          verified: {
            $sum: { $cond: [{ $eq: ['$isVerified', true] }, 1, 0] }
          }
        }
      },
      {
        $group: {
          _id: null,
          totalUsers: { $sum: '$count' },
          roles: { $push: { role: '$_id', count: '$count', verified: '$verified' } }
        }
      },
      {
        $addFields: {
          adminCount: {
            $let: {
              vars: {
                adminRole: {
                  $arrayElemAt: [
                    {
                      $filter: {
                        input: '$roles',
                        as: 'role',
                        cond: { $eq: ['$$role.role', 'admin'] }
                      }
                    },
                    0
                  ]
                }
              },
              in: { $ifNull: ['$$adminRole.count', 0] }
            }
          },
          studentCount: {
            $let: {
              vars: {
                studentRole: {
                  $arrayElemAt: [
                    {
                      $filter: {
                        input: '$roles',
                        as: 'role',
                        cond: { $eq: ['$$role.role', 'student'] }
                      }
                    },
                    0
                  ]
                }
              },
              in: { $ifNull: ['$$studentRole.count', 0] }
            }
          }
        }
      },
      {
        $project: {
          _id: 0,
          totalUsers: 1,
          roles: 1,
          adminCount: 1,
          studentCount: 1,
          verifiedPercentage: {
            $multiply: [
              {
                $divide: [
                  { $sum: '$roles.verified' },
                  '$totalUsers'
                ]
              },
              100
            ]
          }
        }
      }
    ]);

    // Get recent users
    const recentUsers = await User.find()
      .sort('-createdAt')
      .limit(5)
      .select('name email role isVerified createdAt');

    res.status(200).json({
      success: true,
      data: {
        stats: stats[0] || { totalUsers: 0, roles: [] },
        recentUsers
      }
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message
    });
  }
};