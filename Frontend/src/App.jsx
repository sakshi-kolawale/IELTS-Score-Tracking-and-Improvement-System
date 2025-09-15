import React, { useState, useEffect } from 'react';
import { BookOpen, TrendingUp, Award, BarChart, Brain, Clock } from 'lucide-react';
import Dashboard from './components/Dashboard';
import ScoreInput from './components/ScoreInput';
import Analytics from './components/Analytics';
import Recommendations from './components/Recommendations';
import StudyTracker from './components/StudyTracker';
import UserRegistration from './components/UserRegistration';
import GlassCard from './components/GlassCard';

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

const App = () => {
  const [currentUser, setCurrentUser] = useState(null);
  const [username, setUsername] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [scores, setScores] = useState([]);

  const handleUserRegistered = (userId, userName) => {
    setCurrentUser(userId);
    setUsername(userName);
    localStorage.setItem('ielts_user_id', userId);
    localStorage.setItem('ielts_username', userName);
  };

  const handleScoreSubmit = async (scoreData) => {
    try {
      await apiCall(`/users/${currentUser}/scores`, {
        method: 'POST',
        body: JSON.stringify(scoreData)
      });
      
      // Refresh scores
      const updatedScores = await apiCall(`/users/${currentUser}/scores`);
      setScores(updatedScores);
      
      alert('Score added successfully!');
    } catch (error) {
      console.error('Error adding score:', error);
    }
  };

  // Load user from localStorage on component mount
  useEffect(() => {
    const savedUserId = localStorage.getItem('ielts_user_id');
    const savedUsername = localStorage.getItem('ielts_username');
    if (savedUserId && savedUsername) {
      setCurrentUser(parseInt(savedUserId));
      setUsername(savedUsername);
    }
  }, []);

  // Fetch scores when user changes
  useEffect(() => {
    const fetchScores = async () => {
      if (currentUser) {
        try {
          const scoresData = await apiCall(`/users/${currentUser}/scores`);
          setScores(scoresData);
        } catch (error) {
          console.error('Error fetching scores:', error);
        }
      }
    };
    
    fetchScores();
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-pink-900 animate-gradient-x">
        <UserRegistration onUserRegistered={handleUserRegistered} />
      </div>
    );
  }

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
    { id: 'scores', label: 'Add Scores', icon: Award },
    { id: 'analytics', label: 'Analytics', icon: BarChart },
    { id: 'recommendations', label: 'AI Recommendations', icon: Brain },
    { id: 'study', label: 'Study Tracker', icon: Clock }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-purple-900 to-pink-900 animate-gradient-x">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/5 border-b border-white/10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <BookOpen className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">IELTS Tracker</h1>
                <p className="text-sm text-white/70">Welcome back, {username}!</p>
              </div>
            </div>
            
            <button
              onClick={() => {
                localStorage.removeItem('ielts_user_id');
                localStorage.removeItem('ielts_username');
                setCurrentUser(null);
                setUsername('');
              }}
              className="px-4 py-2 text-white/70 hover:text-white transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="sticky top-20 z-40 backdrop-blur-md bg-white/5 border-b border-white/10">
        <div className="container mx-auto px-4">
          <div className="flex space-x-1 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-4 py-3 rounded-t-lg transition-all duration-200 whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-white/10 text-white border-b-2 border-blue-400'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon size={18} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {activeTab === 'dashboard' && <Dashboard userId={currentUser} />}
        {activeTab === 'scores' && <ScoreInput onSubmit={handleScoreSubmit} />}
        {activeTab === 'analytics' && <Analytics userId={currentUser} />}
        {activeTab === 'recommendations' && <Recommendations userId={currentUser} />}
        {activeTab === 'study' && <StudyTracker userId={currentUser} />}
      </main>

      {/* Custom Styles */}
      <style >{`
        @keyframes gradient-x {
          0%, 100% {
            background-size: 200% 200%;
            background-position: left center;
          }
          50% {
            background-size: 200% 200%;
            background-position: right center;
          }
        }
        
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes slide-in {
          from { opacity: 0; transform: translateX(-20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        
        .animate-gradient-x {
          animation: gradient-x 15s ease infinite;
        }
        
        .animate-fade-in {
          animation: fade-in 0.6s ease-out;
        }
        
        .animate-slide-in {
          animation: slide-in 0.6s ease-out;
        }
        
        /* Scrollbar styling */
        ::-webkit-scrollbar {
          width: 8px;
        }
        
        ::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 4px;
        }
        
        ::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.3);
          border-radius: 4px;
        }
        
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.5);
        }
      `}</style>
    </div>
  );
};

export default App;