import React, { useState } from 'react';
import { Clock } from 'lucide-react';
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

const StudyTracker = ({ userId }) => {
  const [session, setSession] = useState({
    section: 'listening',
    duration: '',
    score: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiCall(`/users/${userId}/study-session`, {
        method: 'POST',
        body: JSON.stringify(session)
      });
      setSession({ section: 'listening', duration: '', score: '' });
      alert('Study session recorded successfully!');
    } catch (error) {
      console.error('Error recording study session:', error);
    }
  };

  return (
    <GlassCard className="p-6">
      <h3 className="text-xl font-bold text-white mb-4 flex items-center">
        <Clock className="mr-2" />
        Record Study Session
      </h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="animate-fade-in">
          <label className="block text-sm font-medium text-white/80 mb-1">
            Section
          </label>
          <select
            value={session.section}
            onChange={(e) => setSession({...session, section: e.target.value})}
            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:ring-2 focus:ring-blue-500"
          >
            <option value="listening">Listening</option>
            <option value="reading">Reading</option>
            <option value="writing">Writing</option>
            <option value="speaking">Speaking</option>
          </select>
        </div>
        
        <div className="animate-fade-in">
          <label className="block text-sm font-medium text-white/80 mb-1">
            Duration (minutes)
          </label>
          <input
            type="number"
            min="1"
            value={session.duration}
            onChange={(e) => setSession({...session, duration: e.target.value})}
            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:ring-2 focus:ring-blue-500"
            placeholder="30"
            required
          />
        </div>
        
        <div className="animate-fade-in">
          <label className="block text-sm font-medium text-white/80 mb-1">
            Practice Score (optional)
          </label>
          <input
            type="number"
            min="0"
            max="9"
            step="0.5"
            value={session.score}
            onChange={(e) => setSession({...session, score: e.target.value})}
            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:ring-2 focus:ring-blue-500"
            placeholder="7.0"
          />
        </div>
        
        <button
          type="submit"
          className="w-full py-3 px-6 bg-gradient-to-r from-green-500 to-blue-600 text-white font-medium rounded-lg hover:from-green-600 hover:to-blue-700 transform hover:scale-105 transition-all duration-200"
        >
          Record Session
        </button>
      </form>
    </GlassCard>
  );
};

export default StudyTracker;