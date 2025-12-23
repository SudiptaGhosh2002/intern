// scripts/migrateExistingUsers.js
import mongoose from 'mongoose';
import User from '../models/User.js';
import Student from '../models/Student.js';
import dotenv from 'dotenv';

dotenv.config();

const migrateExistingUsers = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    
    // Find all student users
    const studentUsers = await User.find({ role: 'student' });
    
    console.log(`Found ${studentUsers.length} student users to migrate`);
    
    for (const user of studentUsers) {
      // Check if already has student profile
      const existingStudent = await Student.findOne({ user: user._id });
      
      if (!existingStudent) {
        // Create student profile with default values
        const student = await Student.create({
          name: user.name,
          email: user.email,
          course: 'MERN Bootcamp', // Default course
          enrollmentDate: user.createdAt,
          registrationDate: user.createdAt,
          user: user._id,
          createdBy: user._id
        });
        
        // Link to user
        user.studentProfile = student._id;
        await user.save();
        
        console.log(`Migrated: ${user.email}`);
      }
    }
    
    console.log('Migration complete');
    await mongoose.disconnect();
    
  } catch (error) {
    console.error('Migration error:', error);
  }
};

migrateExistingUsers();