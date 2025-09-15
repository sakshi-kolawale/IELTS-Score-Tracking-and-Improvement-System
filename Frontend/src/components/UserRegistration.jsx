import React, { useState } from 'react';
import { User } from 'lucide-react';
import GlassCard from './GlassCard';

const API_BASE = 'http://localhost:5000/api';

const apiCall = async (endpoint, options = {}) => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });
  return response.json();
};

const UserRegistration = ({ onUserRegistered }) => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    target_score: 7.0
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await apiCall('/register', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      
      if (response.user_id) {
        onUserRegistered(response.user_id, formData.username);
      }
    } catch (error) {
      console.error('Error registering user:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <GlassCard className="p-8 w-full max-w-md animate-fade-in">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="text-white" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-white">Welcome to IELTS Tracker</h2>
          <p className="text-white/70">Create your account to get started</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="animate-slide-in">
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({...formData, username: e.target.value})}
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:ring-2 focus:ring-blue-500"
              placeholder="Username"
              required
            />
          </div>
          
          <div className="animate-slide-in">
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:ring-2 focus:ring-blue-500"
              placeholder="Email"
              required
            />
          </div>
          
          <div className="animate-slide-in">
            <label className="block text-sm font-medium text-white/80 mb-1">
              Target IELTS Score
            </label>
            <select
              value={formData.target_score}
              onChange={(e) => setFormData({...formData, target_score: parseFloat(e.target.value)})}
              className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 text-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="6.0">6.0</option>
              <option value="6.5">6.5</option>
              <option value="7.0">7.0</option>
              <option value="7.5">7.5</option>
              <option value="8.0">8.0</option>
              <option value="8.5">8.5</option>
              <option value="9.0">9.0</option>
            </select>
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-6 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-medium rounded-lg hover:from-blue-600 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Get Started'}
          </button>
        </form>
      </GlassCard>
    </div>
  );
};

export default UserRegistration;