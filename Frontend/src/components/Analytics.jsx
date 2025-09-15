import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { Clock, BookOpen, TrendingUp } from 'lucide-react';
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

const Analytics = ({ userId }) => {
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const data = await apiCall(`/users/${userId}/analytics`);
        setAnalyticsData(data);
      } catch (error) {
        console.error('Error fetching analytics:', error);
      } finally {
        setLoading(false);
      }
    };
    
    if (userId) fetchAnalytics();
  }, [userId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (!analyticsData || analyticsData.message) {
    return (
      <GlassCard className="p-6 text-center">
        <p className="text-white">No analytics data available yet.</p>
      </GlassCard>
    );
  }

  const { score_trends, study_by_section, total_study_time, total_sessions } = analyticsData;

  // Prepare chart data
  const chartData = score_trends.dates.map((date, index) => ({
    date: new Date(date).toLocaleDateString(),
    overall: score_trends.overall[index],
    listening: score_trends.listening[index],
    reading: score_trends.reading[index],
    writing: score_trends.writing[index],
    speaking: score_trends.speaking[index],
  }));

  const studyData = Object.entries(study_by_section).map(([section, time]) => ({
    section: section.charAt(0).toUpperCase() + section.slice(1),
    hours: Math.round(time / 60 * 10) / 10,
    percentage: Math.round((time / total_study_time) * 100)
  }));

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444'];

  return (
    <div className="space-y-6">
      {/* Study Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GlassCard className="p-4 text-center animate-slide-in hover">
          <Clock className="mx-auto mb-2 text-blue-400" size={24} />
          <p className="text-sm text-white/70">Total Study Time</p>
          <p className="text-2xl font-bold text-white">
            <AnimatedCounter end={Math.round(total_study_time / 60)} suffix="h" />
          </p>
        </GlassCard>
        
        <GlassCard className="p-4 text-center animate-slide-in hover">
          <BookOpen className="mx-auto mb-2 text-green-400" size={24} />
          <p className="text-sm text-white/70">Study Sessions</p>
          <p className="text-2xl font-bold text-white">
            <AnimatedCounter end={total_sessions} />
          </p>
        </GlassCard>
        
        <GlassCard className="p-4 text-center animate-slide-in hover">
          <TrendingUp className="mx-auto mb-2 text-purple-400" size={24} />
          <p className="text-sm text-white/70">Avg Session</p>
          <p className="text-2xl font-bold text-white">
            <AnimatedCounter end={Math.round(total_study_time / total_sessions)} suffix="m" />
          </p>
        </GlassCard>
      </div>

      {/* Score Progress Chart */}
      <GlassCard className="p-6">
        <h3 className="text-xl font-bold text-white mb-4">Score Progress</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
              <XAxis dataKey="date" stroke="rgba(255,255,255,0.7)" />
              <YAxis domain={[0, 9]} stroke="rgba(255,255,255,0.7)" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: 'rgba(0,0,0,0.8)', 
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: '8px'
                }} 
              />
              <Line type="monotone" dataKey="overall" stroke="#3B82F6" strokeWidth={3} dot={{ fill: '#3B82F6', r: 4 }} />
              <Line type="monotone" dataKey="listening" stroke="#10B981" strokeWidth={2} />
              <Line type="monotone" dataKey="reading" stroke="#F59E0B" strokeWidth={2} />
              <Line type="monotone" dataKey="writing" stroke="#EF4444" strokeWidth={2} />
              <Line type="monotone" dataKey="speaking" stroke="#8B5CF6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Study Time Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GlassCard className="p-6">
          <h3 className="text-xl font-bold text-white mb-4">Study Time by Section</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="section" stroke="rgba(255,255,255,0.7)" />
                <YAxis stroke="rgba(255,255,255,0.7)" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(0,0,0,0.8)', 
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '8px'
                  }} 
                />
                <Bar dataKey="hours" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="p-6">
          <h3 className="text-xl font-bold text-white mb-4">Study Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={studyData}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="percentage"
                  label={({ section, percentage }) => `${section}: ${percentage}%`}
                >
                  {studyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(0,0,0,0.8)', 
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '8px'
                  }} 
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>
    </div>
  );
};

export default Analytics;