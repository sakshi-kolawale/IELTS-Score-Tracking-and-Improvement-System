import React, { useState, useEffect } from 'react';
import { Brain } from 'lucide-react';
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

const Recommendations = ({ userId }) => {
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const data = await apiCall(`/users/${userId}/recommendations`);
      setRecommendations(data);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userId) fetchRecommendations();
  }, [userId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">AI Recommendations</h2>
        <button
          onClick={fetchRecommendations}
          disabled={loading}
          className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-medium rounded-lg hover:from-blue-600 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50"
        >
          {loading ? 'Generating...' : 'Refresh'}
        </button>
      </div>

      {recommendations && (
        <GlassCard className="p-6 animate-fade-in">
          <div className="flex items-center mb-4">
            <Brain className="mr-2 text-purple-400" />
            <h3 className="text-xl font-bold text-white">Personalized Study Plan</h3>
          </div>
          
          <div className="prose prose-invert max-w-none">
            <pre className="whitespace-pre-wrap text-white/80 leading-relaxed font-sans">
              {recommendations.recommendation}
            </pre>
          </div>
          
          {recommendations.focus_areas && (
            <div className="mt-6 pt-6 border-t border-white/20">
              <h4 className="text-lg font-semibold text-white mb-3">Focus Areas Analysis</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-white/70 mb-2">Current Average Scores:</p>
                  <div className="space-y-1">
                    {Object.entries(recommendations.focus_areas.scores || {}).map(([section, score]) => (
                      <div key={section} className="flex justify-between">
                        <span className="capitalize text-white/80">{section}:</span>
                        <span className="text-white font-medium">{score.toFixed(1)}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <p className="text-white/70 mb-2">Weakest Area:</p>
                  <p className="capitalize text-yellow-400 font-semibold">
                    {recommendations.focus_areas.weakest}
                  </p>
                  
                  {recommendations.focus_areas.recommendations && (
                    <div className="mt-3">
                      <p className="text-white/70 mb-2 text-sm">Quick Tips:</p>
                      <ul className="space-y-1">
                        {recommendations.focus_areas.recommendations.slice(0, 3).map((tip, index) => (
                          <li key={index} className="text-white/60 text-sm flex items-start">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2 mr-2 flex-shrink-0"></div>
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
          
          <p className="text-xs text-white/50 mt-4">
            Generated on: {new Date(recommendations.generated_at).toLocaleString()}
          </p>
        </GlassCard>
      )}
    </div>
  );
};

export default Recommendations;