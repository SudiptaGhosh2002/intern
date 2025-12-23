// models/Student.js
import mongoose from 'mongoose';

const StudentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true,
    maxlength: [50, 'Name cannot be more than 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    lowercase: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email'
    ]
  },
  course: {
    type: String,
    required: [true, 'Please add a course'],
    enum: ['MERN Bootcamp', 'Web Development', 'Data Science', 'UX/UI Design', 'Computer Science', 'Engineering', 'Business Administration', 'Medicine', 'Law', 'Arts & Humanities', 'Other']
  },
  enrollmentDate: {
    type: Date,
    default: Date.now
  },
  registrationDate: { // Add this field
    type: Date,
    default: Date.now
  },
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true,
    unique: true // One student profile per user
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Reverse populate with virtuals (optional)
StudentSchema.virtual('userDetails', {
  ref: 'User',
  localField: 'user',
  foreignField: '_id',
  justOne: true
});

const Student = mongoose.model('Student', StudentSchema);

export default Student;