import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';
import { getStudents, deleteStudent } from '../services/studentService';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const navigator = useNavigate();
  useEffect(() => {
    const fetchStudents = async () => {
      try {
        setLoading(true);
        const data = await getStudents({ search });
        setStudents(data.data);
      } catch (err) {
        setError(err.message || 'Failed to fetch students');
        toast.error(err.message || 'Failed to fetch students');
      } finally {
        setLoading(false);
      }
    };
    fetchStudents();
  }, [search]);

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigator('/login');
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      try {
        await deleteStudent(id);
        setStudents(students.filter((s) => s._id !== id));
        toast.success('Student deleted successfully');
      } catch (err) {
        toast.error(err.message || 'Failed to delete student');
      }
    }
  };
  
  const handleEdit = (id) => {
    // TODO: Implement edit functionality
    console.log('Edit student with id:', id);
    toast('Edit functionality is not implemented yet.');
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold">Admin Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">Welcome, {user?.name}</span>
              <button
                onClick={handleLogout}
                className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="bg-white shadow rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold">Student Management</h2>
              <button className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600">
                Add Student
              </button>
            </div>
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            {loading ? (
              <p>Loading...</p>
            ) : error ? (
              <p className="text-red-500">{error}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                  <thead className="bg-gray-800 text-white">
                    <tr>
                      <th className="py-2 px-4">Name</th>
                      <th className="py-2 px-4">Email</th>
                      <th className="py-2 px-4">Course</th>
                      <th className="py-2 px-4">Enrollment Date</th>
                      <th className="py-2 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr key={student._id} className="border-b">
                        <td className="py-2 px-4">{student.name}</td>
                        <td className="py-2 px-4">{student.email}</td>
                        <td className="py-2 px-4">{student.course}</td>
                        <td className="py-2 px-4">
                          {new Date(student.enrollmentDate).toLocaleDateString()}
                        </td>
                        <td className="py-2 px-4">
                          <button onClick={() => handleEdit(student._id)} className="bg-blue-500 text-white px-2 py-1 rounded hover:bg-blue-600 mr-2">
                            Edit
                          </button>
                          <button onClick={() => handleDelete(student._id)} className="bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600">
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;