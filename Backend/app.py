# app.py - Main Flask Application
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, timedelta
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler
import pickle
import os
# from openai import OpenAI
from openai import OpenAI

from dotenv import load_dotenv
from flask import Flask
from flask_cors import CORS

load_dotenv()

app = Flask(__name__)



app = Flask(__name__)
# CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)
# CORS(app, resources={r"/api/*": {"origins": "http://localhost:5173"}})
# app.config['SQLALCHEMY_DATABASE_URI'] = 'mysql+pymysql://username:password@localhost/ielts_db'
# app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
# app.config['SECRET_KEY'] = 'your-secret-key'
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv("DATABASE_URL")
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = os.getenv("SECRET_KEY")
db = SQLAlchemy(app)
CORS(app)

# Database Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    target_score = db.Column(db.Float, nullable=False, default=7.0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    scores = db.relationship('Score', backref='user', lazy=True)

class Score(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    test_date = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    listening = db.Column(db.Float, nullable=False)
    reading = db.Column(db.Float, nullable=False)
    writing = db.Column(db.Float, nullable=False)
    speaking = db.Column(db.Float, nullable=False)
    overall = db.Column(db.Float, nullable=False)
    test_type = db.Column(db.String(20), nullable=False, default='practice')  # practice, mock, actual

class StudySession(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    section = db.Column(db.String(20), nullable=False)
    duration = db.Column(db.Integer, nullable=False)  # in minutes
    score = db.Column(db.Float, nullable=True)
    date = db.Column(db.DateTime, default=datetime.utcnow)

class Recommendation(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    recommendation_text = db.Column(db.Text, nullable=False)
    focus_areas = db.Column(db.JSON)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

# ML Model Class
class IELTSPredictor:
    def __init__(self):
        self.model = RandomForestRegressor(n_estimators=100, random_state=42)
        self.scaler = StandardScaler()
        self.is_trained = False
        
    def prepare_features(self, user_id):
        """Prepare features for prediction"""
        user = User.query.get(user_id)
        scores = Score.query.filter_by(user_id=user_id).order_by(Score.test_date.desc()).limit(10).all()
        study_sessions = StudySession.query.filter_by(user_id=user_id).all()
        
        if not scores:
            return None
            
        features = []
        
        # Recent performance features
        recent_scores = scores[:5]
        avg_listening = np.mean([s.listening for s in recent_scores])
        avg_reading = np.mean([s.reading for s in recent_scores])
        avg_writing = np.mean([s.writing for s in recent_scores])
        avg_speaking = np.mean([s.speaking for s in recent_scores])
        
        # Progress features
        if len(scores) >= 2:
            progress = scores[0].overall - scores[-1].overall
        else:
            progress = 0
            
        # Study time features
        total_study_time = sum([s.duration for s in study_sessions])
        study_consistency = len(study_sessions) / max(1, (datetime.utcnow() - user.created_at).days)
        
        features = [
            avg_listening, avg_reading, avg_writing, avg_speaking,
            progress, total_study_time, study_consistency,
            user.target_score, len(scores)
        ]
        
        return np.array(features).reshape(1, -1)
    
    def train_model(self):
        """Train the model with existing data"""
        users = User.query.all()
        X, y = [], []
        
        for user in users:
            scores = Score.query.filter_by(user_id=user.id).order_by(Score.test_date.desc()).all()
            if len(scores) < 2:
                continue
                
            for i in range(len(scores) - 1):
                features = self.prepare_features(user.id)
                if features is not None:
                    X.append(features.flatten())
                    y.append(scores[i].overall)
        
        if len(X) > 10:  # Need minimum data to train
            X = np.array(X)
            y = np.array(y)
            X_scaled = self.scaler.fit_transform(X)
            self.model.fit(X_scaled, y)
            self.is_trained = True
            
            # Save the trained model
            with open('ielts_model.pkl', 'wb') as f:
                pickle.dump((self.model, self.scaler), f)
    
    def predict_score(self, user_id):
        """Predict next score for user"""
        if not self.is_trained:
            if os.path.exists('ielts_model.pkl'):
                with open('ielts_model.pkl', 'rb') as f:
                    self.model, self.scaler = pickle.load(f)
                    self.is_trained = True
            else:
                self.train_model()
        
        features = self.prepare_features(user_id)
        if features is None or not self.is_trained:
            return None
            
        features_scaled = self.scaler.transform(features)
        prediction = self.model.predict(features_scaled)[0]
        return round(prediction, 1)
    
    def get_improvement_areas(self, user_id):
        """Identify areas needing improvement"""
        scores = Score.query.filter_by(user_id=user_id).order_by(Score.test_date.desc()).limit(5).all()
        if not scores:
            return {}
        
        # Calculate average scores for each section
        avg_scores = {
            'listening': np.mean([s.listening for s in scores]),
            'reading': np.mean([s.reading for s in scores]),
            'writing': np.mean([s.writing for s in scores]),
            'speaking': np.mean([s.speaking for s in scores])
        }
        
        # Find weakest areas
        sorted_scores = sorted(avg_scores.items(), key=lambda x: x[1])
        
        improvement_areas = {
            'weakest': sorted_scores[0][0],
            'scores': avg_scores,
            'recommendations': self.get_section_recommendations(sorted_scores[0][0], sorted_scores[0][1])
        }
        
        return improvement_areas
    
    def get_section_recommendations(self, section, score):
        """Get specific recommendations for a section"""
        recommendations = {
            'listening': {
                'low': ['Practice with different accents', 'Improve vocabulary', 'Learn to predict answers'],
                'medium': ['Practice note-taking skills', 'Focus on detail questions', 'Work on concentration'],
                'high': ['Practice complex academic listening', 'Master inference questions']
            },
            'reading': {
                'low': ['Build vocabulary', 'Practice skimming and scanning', 'Learn question types'],
                'medium': ['Improve time management', 'Practice inference questions', 'Work on paraphrasing'],
                'high': ['Master complex texts', 'Practice summary completion']
            },
            'writing': {
                'low': ['Learn essay structure', 'Build academic vocabulary', 'Practice basic grammar'],
                'medium': ['Improve coherence and cohesion', 'Practice different task types', 'Work on examples'],
                'high': ['Refine arguments', 'Perfect complex sentences', 'Master advanced vocabulary']
            },
            'speaking': {
                'low': ['Practice pronunciation', 'Build confidence', 'Learn common topics'],
                'medium': ['Improve fluency', 'Practice complex structures', 'Work on coherence'],
                'high': ['Master advanced topics', 'Perfect pronunciation', 'Use sophisticated vocabulary']
            }
        }
        
        if score < 5.5:
            level = 'low'
        elif score < 7.0:
            level = 'medium'
        else:
            level = 'high'
            
        return recommendations.get(section, {}).get(level, [])

# Initialize ML model
predictor = IELTSPredictor()

# AI Recommendation System
class AIRecommendationSystem:
    def __init__(self):
        # self.client = openai.OpenAI(api_key=os.getenv('OPENAI_API_KEY'))
        self.client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    
    def generate_study_plan(self, user_id):
        """Generate personalized study plan using AI"""
        user = User.query.get(user_id)
        scores = Score.query.filter_by(user_id=user_id).order_by(Score.test_date.desc()).limit(5).all()
        improvement_areas = predictor.get_improvement_areas(user_id)
        
        if not scores:
            return "Please take a practice test first to get personalized recommendations."
        
        # Prepare context for AI
        context = f"""
        User Profile:
        - Target Score: {user.target_score}
        - Current Average Scores:
          - Listening: {improvement_areas['scores']['listening']:.1f}
          - Reading: {improvement_areas['scores']['reading']:.1f}
          - Writing: {improvement_areas['scores']['writing']:.1f}
          - Speaking: {improvement_areas['scores']['speaking']:.1f}
        - Weakest Area: {improvement_areas['weakest']}
        - Recent Overall Score: {scores[0].overall}
        
        Generate a comprehensive 4-week study plan with specific daily activities,
        resources, and focus areas. Include time allocation and progress milestones.
        """
        
        try:
            response = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are an IELTS expert creating personalized study plans."},
                    {"role": "user", "content": context}
                ],
                max_tokens=1500
            )
            
            return response.choices[0].message.content
        except Exception as e:
            return f"Error generating recommendations: {str(e)}"

ai_recommender = AIRecommendationSystem()

# API Routes
@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json()
    
    user = User(
        username=data['username'],
        email=data['email'],
        target_score=data.get('target_score', 7.0)
    )
    
    db.session.add(user)
    db.session.commit()
    
    return jsonify({'message': 'User registered successfully', 'user_id': user.id})

# @app.route('/api/users/<int:user_id>/scores', methods=['POST'])
# def add_score(user_id):
#     data = request.get_json()
    
#     score = Score(
#         user_id=user_id,
#         listening=data['listening'],
#         reading=data['reading'],
#         writing=data['writing'],
#         speaking=data['speaking'],
#         overall=(data['listening'] + data['reading'] + data['writing'] + data['speaking']) / 4,
#         test_type=data.get('test_type', 'practice')
#     )
    
#     db.session.add(score)
#     db.session.commit()
    
#     return jsonify({'message': 'Score added successfully'})

@app.route('/api/users/<int:user_id>/scores', methods=['POST'])
def add_score(user_id):
    try:
        data = request.get_json(force=True)

        # Validate required fields
        required_fields = ['listening', 'reading', 'writing', 'speaking']
        for field in required_fields:
            if field not in data:
                return jsonify({"error": f"Missing field: {field}"}), 400

        score = Score(
            user_id=user_id,
            listening=float(data['listening']),
            reading=float(data['reading']),
            writing=float(data['writing']),
            speaking=float(data['speaking']),
            overall=(float(data['listening']) + float(data['reading']) +
                     float(data['writing']) + float(data['speaking'])) / 4,
            test_type=data.get('test_type', 'practice')
        )

        db.session.add(score)
        db.session.commit()

        return jsonify({'message': 'Score added successfully'}), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500


@app.route('/api/users/<int:user_id>/scores', methods=['GET'])
def get_scores(user_id):
    scores = Score.query.filter_by(user_id=user_id).order_by(Score.test_date.desc()).all()
    
    scores_data = []
    for score in scores:
        scores_data.append({
            'id': score.id,
            'test_date': score.test_date.isoformat(),
            'listening': score.listening,
            'reading': score.reading,
            'writing': score.writing,
            'speaking': score.speaking,
            'overall': score.overall,
            'test_type': score.test_type
        })
    
    return jsonify(scores_data)

@app.route('/api/users/<int:user_id>/dashboard', methods=['GET'])
def get_dashboard(user_id):
    user = User.query.get(user_id)
    scores = Score.query.filter_by(user_id=user_id).order_by(Score.test_date.desc()).all()
    
    if not scores:
        return jsonify({'message': 'No scores available'})
    
    # Calculate statistics
    latest_score = scores[0]
    improvement_areas = predictor.get_improvement_areas(user_id)
    predicted_score = predictor.predict_score(user_id)
    
    # Calculate progress
    if len(scores) >= 2:
        progress = latest_score.overall - scores[-1].overall
    else:
        progress = 0
    
    dashboard_data = {
        'user': {
            'username': user.username,
            'target_score': user.target_score
        },
        'latest_score': {
            'overall': latest_score.overall,
            'listening': latest_score.listening,
            'reading': latest_score.reading,
            'writing': latest_score.writing,
            'speaking': latest_score.speaking,
            'date': latest_score.test_date.isoformat()
        },
        'predicted_next_score': predicted_score,
        'progress': progress,
        'improvement_areas': improvement_areas,
        'total_tests': len(scores)
    }
    
    return jsonify(dashboard_data)

@app.route('/api/users/<int:user_id>/recommendations', methods=['GET'])
def get_recommendations(user_id):
    # Check if we have recent recommendations
    recent_rec = Recommendation.query.filter_by(user_id=user_id)\
        .filter(Recommendation.created_at >= datetime.utcnow() - timedelta(days=7))\
        .first()
    
    if recent_rec:
        return jsonify({
            'recommendation': recent_rec.recommendation_text,
            'focus_areas': recent_rec.focus_areas,
            'generated_at': recent_rec.created_at.isoformat()
        })
    
    # Generate new recommendations
    recommendation_text = ai_recommender.generate_study_plan(user_id)
    improvement_areas = predictor.get_improvement_areas(user_id)
    
    # Save to database
    recommendation = Recommendation(
        user_id=user_id,
        recommendation_text=recommendation_text,
        focus_areas=improvement_areas
    )
    
    db.session.add(recommendation)
    db.session.commit()
    
    return jsonify({
        'recommendation': recommendation_text,
        'focus_areas': improvement_areas,
        'generated_at': recommendation.created_at.isoformat()
    })

@app.route('/api/users/<int:user_id>/study-session', methods=['POST'])
def add_study_session(user_id):
    data = request.get_json()
    
    session = StudySession(
        user_id=user_id,
        section=data['section'],
        duration=data['duration'],
        score=data.get('score')
    )
    
    db.session.add(session)
    db.session.commit()
    
    return jsonify({'message': 'Study session recorded successfully'})

@app.route('/api/users/<int:user_id>/analytics', methods=['GET'])
def get_analytics(user_id):
    scores = Score.query.filter_by(user_id=user_id).order_by(Score.test_date).all()
    study_sessions = StudySession.query.filter_by(user_id=user_id).all()
    
    if not scores:
        return jsonify({'message': 'No data available'})
    
    # Score trends
    score_trends = {
        'dates': [s.test_date.isoformat() for s in scores],
        'overall': [s.overall for s in scores],
        'listening': [s.listening for s in scores],
        'reading': [s.reading for s in scores],
        'writing': [s.writing for s in scores],
        'speaking': [s.speaking for s in scores]
    }
    
    # Study time by section
    study_by_section = {}
    for session in study_sessions:
        if session.section not in study_by_section:
            study_by_section[session.section] = 0
        study_by_section[session.section] += session.duration
    
    return jsonify({
        'score_trends': score_trends,
        'study_by_section': study_by_section,
        'total_study_time': sum(study_by_section.values()),
        'total_sessions': len(study_sessions)
    })

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True)