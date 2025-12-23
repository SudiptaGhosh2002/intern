import express from 'express';
import {
  getStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
  getMyProfile,
  bulkCreateStudents,
  exportStudents,
} from '../controllers/studentController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/role.js';

const router = express.Router();

// All routes are protected
router.use(protect);

router.route('/bulk').post(authorize('admin'), bulkCreateStudents);
router.route('/export').get(authorize('admin'), exportStudents);

router.route('/profile/me').get(getMyProfile);
router.route('/')
  .get(authorize('admin'), getStudents)
  .post(authorize('admin'), createStudent);

router.route('/:id')
  .get(getStudent)
  .put(updateStudent)
  .delete(authorize('admin'), deleteStudent);

export default router;