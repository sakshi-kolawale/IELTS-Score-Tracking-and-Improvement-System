import React, { useState, useEffect } from 'react';
import { Target, TrendingUp, Brain, Award, Zap } from 'lucide-react';
import GlassCard from './GlassCard';
import AnimatedCounter from './AnimatedCounter';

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

const Dashboard = ({ userId }) => {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const data = await apiCall(`/users/${userId}/dashboard`);
        setDashboardData(data);
      } catch (error) {
        console.error('Error fetching dashboard:', error);
      } finally {
        setLoading(false);
      }
    };
    
    if (userId) fetchDashboard();
  }, [userId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (!dashboardData || dashboardData.message) {
    return (
      <GlassCard className="p-6 text-center">
        <p className="text-white">No scores available. Add your first score to get started!</p>
      </GlassCard>
    );
  }

  const { user, latest_score, predicted_next_score, progress, improvement_areas, total_tests } = dashboardData;

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <GlassCard className="p-4 text-center animate-slide-in hover">
          <Target className="mx-auto mb-2 text-blue-400" size={24} />
          <p className="text-sm text-white/70">Current Score</p>
          <p className="text-2xl font-bold text-white">
            <AnimatedCounter end={latest_score.overall} />
          </p>
        </GlassCard>
        
        <GlassCard className="p-4 text-center animate-slide-in hover">
          <TrendingUp className="mx-auto mb-2 text-green-400" size={24} />
          <p className="text-sm text-white/70">Progress</p>
          <p className={`text-2xl font-bold ${progress >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {progress >= 0 ? '+' : ''}<AnimatedCounter end={progress} />
          </p>
        </GlassCard>
        
        <GlassCard className="p-4 text-center animate-slide-in hover">
          <Brain className="mx-auto mb-2 text-purple-400" size={24} />
          <p className="text-sm text-white/70">Predicted Score</p>
          <p className="text-2xl font-bold text-white">
            {predicted_next_score ? <AnimatedCounter end={predicted_next_score} /> : 'N/A'}
          </p>
        </GlassCard>
        
        <GlassCard className="p-4 text-center animate-slide-in hover">
          <Award className="mx-auto mb-2 text-yellow-400" size={24} />
          <p className="text-sm text-white/70">Target Score</p>
          <p className="text-2xl font-bold text-white">
            <AnimatedCounter end={user.target_score} />
          </p>
        </GlassCard>
      </div>

      {/* Section Scores */}
      <GlassCard className="p-6">
        <h3 className="text-xl font-bold text-white mb-4">Latest Scores Breakdown</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['listening', 'reading', 'writing', 'speaking'].map((section) => (
            <div key={section} className="text-center animate-fade-in">
              <p className="text-sm text-white/70 capitalize mb-2">{section}</p>
              <div className="relative">
                <svg className="w-16 h-16 mx-auto transform -rotate-90">
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="6"
                    fill="transparent"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke="rgba(59, 130, 246, 0.8)"
                    strokeWidth="6"
                    fill="transparent"
                    strokeDasharray={`${(latest_score[section] / 9) * 175.929} 175.929`}
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <p className="absolute inset-0 flex items-center justify-center text-white font-bold">
                  {latest_score[section]}
                </p>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Improvement Areas */}
      {improvement_areas && (
        <GlassCard className="p-6">
          <h3 className="text-xl font-bold text-white mb-4 flex items-center">
            <Zap className="mr-2 text-yellow-400" />
            Areas for Improvement
          </h3>
          <div className="space-y-3">
            <p className="text-white/80">
              Focus on: <span className="font-semibold capitalize text-yellow-400">{improvement_areas.weakest}</span>
            </p>
            <div className="space-y-2">
              {improvement_areas.recommendations.map((rec, index) => (
                <div key={index} className="flex items-start space-x-2 animate-fade-in">
                  <div className="w-2 h-2 rounded-full bg-blue-400 mt-2 flex-shrink-0"></div>
                  <p className="text-white/70">{rec}</p>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>
      )}
    </div>
  );
};

export default Dashboard;