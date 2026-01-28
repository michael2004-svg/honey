import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, User } from 'lucide-react';
import axios from 'axios';

const AdminLogin = () => {
  const navigate = useNavigate();
  const [credentials, setCredentials] = useState({
    username: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      console.log('Attempting login with:', credentials.username);
      console.log('API URL:', 'http://localhost:5000/api/admin/login');
      
      const response = await axios.post(
        'http://localhost:5000/api/admin/login',
        credentials,
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      console.log('Login response:', response.data);

      if (response.data.success) {
        localStorage.setItem('adminToken', response.data.data.token);
        localStorage.setItem('adminUser', JSON.stringify(response.data.data.user));
        console.log('Login successful, redirecting...');
        navigate('/admin/dashboard');
      } else {
        setError('Login failed. Please check your credentials.');
      }
    } catch (err) {
      console.error('Login error:', err);
      console.error('Error response:', err.response?.data);
      
      if (err.response) {
        // Server responded with error
        setError(err.response.data?.message || 'Invalid username or password');
      } else if (err.request) {
        // Request made but no response
        setError('Cannot connect to server. Please make sure the backend is running on port 5000.');
      } else {
        // Other errors
        setError('Login failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-honey-500 to-honey-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-honey-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-honey-600" />
          </div>
          <h1 className="text-3xl font-bold text-earth-900">Admin Login</h1>
          <p className="text-earth-600 mt-2">Honey E-Commerce Dashboard</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-6 text-sm">
            <strong>Error:</strong> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-earth-700 mb-2">
              Username
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-earth-400" />
              <input
                type="text"
                value={credentials.username}
                onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                className="w-full pl-10 pr-4 py-3 border-2 border-earth-200 rounded-lg focus:outline-none focus:border-honey-500 transition-colors"
                placeholder="Enter username"
                required
                autoComplete="username"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-earth-700 mb-2">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-earth-400" />
              <input
                type="password"
                value={credentials.password}
                onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                className="w-full pl-10 pr-4 py-3 border-2 border-earth-200 rounded-lg focus:outline-none focus:border-honey-500 transition-colors"
                placeholder="Enter password"
                required
                autoComplete="current-password"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-honey-500 to-honey-600 text-white font-semibold py-3 rounded-lg hover:from-honey-600 hover:to-honey-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Logging in...' : 'Login to Dashboard'}
          </button>
        </form>

        <div className="mt-6 p-4 bg-earth-50 rounded-lg">
          <p className="text-sm text-earth-600 text-center mb-2">Default Credentials:</p>
          <div className="font-mono text-sm bg-white p-3 rounded border border-earth-200">
            <div>Username: <span className="font-bold">admin</span></div>
            <div>Password: <span className="font-bold">admin123</span></div>
          </div>
          <p className="text-xs text-red-600 mt-2 text-center">
            ⚠️ Change password after first login
          </p>
        </div>

        {/* Debug info */}
        <div className="mt-4 p-3 bg-gray-100 rounded text-xs text-gray-600">
          <div>Backend: http://localhost:5000</div>
          <div>Check browser console (F12) for detailed errors</div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;