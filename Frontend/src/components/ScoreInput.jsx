import React, { useState } from 'react';
import { Award } from 'lucide-react';
import GlassCard from './GlassCard';

const ScoreInput = ({ onSubmit }) => {
  const [scores, setScores] = useState({
    listening: '',
    reading: '',
    writing: '',
    speaking: '',
    test_type: 'practice'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(scores);
    setScores({ listening: '', reading: '', writing: '', speaking: '', test_type: 'practice' });
  };

  return (
    <GlassCard className="p-6">
      <h3 className="text-xl font-bold text-white mb-4 flex items-center">
        <Award className="mr-2" />
        Add New Score
      </h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          {['listening', 'reading', 'writing', 'speaking'].map((section) => (
            <div key={section} className="animate-fade-in">
              <label className="block text-sm font-medium text-white/80 mb-1 capitalize">
                {section}
              </label>
              <input
                type="number"
                min="0"
                max="9"
                step="0.5"
                value={scores[section]}
                onChange={(e) => setScores({...scores, [section]: e.target.value})}
                className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-white/50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0.0"
                required
              />
            </div>
          ))}
        </div>
        <div className="animate-fade-in">
          <label className="block text-sm font-medium text-white/80 mb-1">
            Test Type
          </label>
          <select
            value={scores.test_type}
            onChange={(e) => setScores({...scores, test_type: e.target.value})}
            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:ring-2 focus:ring-blue-500"
          >
            <option value="practice">Practice Test</option>
            <option value="mock">Mock Test</option>
            <option value="actual">Actual Test</option>
          </select>
        </div>
        <button
          type="submit"
          className="w-full py-3 px-6 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-medium rounded-lg hover:from-blue-600 hover:to-purple-700 transform hover:scale-105 transition-all duration-200"
        >
          Add Score
        </button>
      </form>
    </GlassCard>
  );
};

export default ScoreInput;