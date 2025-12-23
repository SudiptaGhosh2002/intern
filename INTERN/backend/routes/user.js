import express from 'express';
import {
  getMe,
  updateDetails,
  getUsers,
  getUser,
  updateUserRole,
  deleteUser,
  getUserStats
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';
import { userValidators } from '../utils/validators.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Current user routes
router.route('/me')
  .get(getMe)
  .put(userValidators.updateDetails, updateDetails);

// Admin only routes
router.route('/')
  .get(authorize('admin'), userValidators.getUsers, getUsers);

router.route('/stats')
  .get(authorize('admin'), getUserStats);

router.route('/:id')
  .get(authorize('admin'), userValidators.getUser, getUser)
  .delete(authorize('admin'), userValidators.getUser, deleteUser);

router.route('/:id/role')
  .put(authorize('admin'), userValidators.updateUserRole, updateUserRole);

export default router;