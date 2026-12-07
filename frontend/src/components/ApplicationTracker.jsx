import React, { useState, useEffect } from 'react';
import { CheckCircle2, Circle, Clock, Video, FileCode } from 'lucide-react';
import { apiCall } from '../utils/api';

export default function ApplicationTracker({ onStartAssessment }) {
  const [pipelineStage, setPipelineStage] = useState('Applied');
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);

  const stages = [
    'Applied',
    'Resume Screened',
    'Technical Assessment Assigned',
    'Technical Assessment Completed',
    'Communication Round Invited',
    'Communication Round Completed',
    'HR Interview Scheduled',
    'Offer Released',
    'Hired'
  ];

  useEffect(() => {
    fetchPipelineData();
  }, []);

  const fetchPipelineData = async () => {
    try {
      // Get stage
      const stageData = await apiCall('/api/pipeline/my-pipeline'); // Need a generic route or just use user info
      // Actually /api/auth/me has the user, let's fetch /api/pipeline/user
      const overview = await apiCall('/api/pipeline/overview'); // that's for recruiters
      
      // Let's use the current user from auth me to find stage
      const user = await apiCall('/api/auth/me');
      setPipelineStage(user.pipeline_stage || 'Applied');

      // Check for assigned assessments
      if (['Technical Assessment Assigned', 'Communication Round Invited'].includes(user.pipeline_stage)) {
        try {
            const assessmentData = await apiCall('/api/assessments/my-assessment');
            setAssessment(assessmentData);
        } catch (e) {
            console.log('No active assessments');
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStageIndex = (stage) => stages.indexOf(stage);
  const currentIndex = getStageIndex(pipelineStage);

  if (loading) return <div className="p-8 text-center">Loading your application status...</div>;

  return (
    <div className="container max-w-4xl mx-auto py-12">
      <div className="card p-8 shadow-xl border-t-4 border-primary">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Application Tracker</h2>
        <p className="text-gray-600 mb-8">Track your progress through the TalentAI hiring process.</p>

        {/* Progress Tracker */}
        <div className="relative mb-12 mt-8">
          <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-200 -translate-y-1/2 rounded-full"></div>
          <div 
            className="absolute top-1/2 left-0 h-1 bg-primary -translate-y-1/2 rounded-full transition-all duration-500" 
            style={{ width: `${Math.max(0, (currentIndex / (stages.length - 1)) * 100)}%` }}
          ></div>
          
          <div className="relative flex justify-between">
            {stages.map((stage, idx) => {
              const isCompleted = idx < currentIndex;
              const isCurrent = idx === currentIndex;
              const isPending = idx > currentIndex;
              
              // Only show key stages to avoid clutter
              const showDot = [0, 2, 4, 6, 8].includes(idx);
              if (!showDot) return <div key={idx} className="w-0"></div>;

              return (
                <div key={idx} className="flex flex-col items-center relative z-10 w-24">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center bg-white border-2 transition-all duration-300 ${isCompleted ? 'border-primary text-primary' : isCurrent ? 'border-primary bg-green-50 text-primary scale-110 shadow-lg' : 'border-gray-300 text-gray-300'}`}>
                    {isCompleted ? <CheckCircle2 size={20} /> : isCurrent ? <Clock size={20} className="animate-pulse" /> : <Circle size={16} />}
                  </div>
                  <div className={`text-xs mt-3 font-semibold text-center ${isCurrent ? 'text-primary' : isCompleted ? 'text-gray-700' : 'text-gray-400'}`}>
                    {stage.replace(' Assigned', '').replace(' Invited', '').replace(' Scheduled', '')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Required Section */}
        {pipelineStage === 'Technical Assessment Assigned' && assessment && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6">
            <div className="flex items-start gap-4">
              <div className="bg-blue-100 p-3 rounded-lg text-blue-600">
                <FileCode size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-blue-900 mb-1">Action Required: Technical Assessment</h3>
                <p className="text-blue-800 mb-4">You have been assigned the <strong>{assessment.title}</strong>. Please complete it within the next 48 hours.</p>
                <button 
                    className="btn-primary"
                    onClick={() => onStartAssessment('technical')}
                >
                  Start Assessment Now
                </button>
              </div>
            </div>
          </div>
        )}

        {pipelineStage === 'Communication Round Invited' && (
          <div className="bg-purple-50 border border-purple-200 rounded-xl p-6 mb-6">
            <div className="flex items-start gap-4">
              <div className="bg-purple-100 p-3 rounded-lg text-purple-600">
                <Video size={24} />
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-purple-900 mb-1">Action Required: Communication Round</h3>
                <p className="text-purple-800 mb-4">Congratulations! You've cleared the technical round. Please complete your AI Communication Interview.</p>
                <button 
                    className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-6 rounded-lg shadow transition-colors"
                    onClick={() => onStartAssessment('communication')}
                >
                  Start AI Interview Now
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Status Message */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 text-center">
            <h4 className="text-lg font-semibold text-gray-800 mb-2">Current Status: {pipelineStage}</h4>
            <p className="text-gray-600">
                {pipelineStage === 'Applied' && "We have received your application and are reviewing it."}
                {pipelineStage === 'Resume Screened' && "Your resume has passed our initial screening. We will assign a technical assessment shortly."}
                {pipelineStage === 'Technical Assessment Completed' && "Your technical assessment is under review by our team."}
                {pipelineStage === 'Communication Round Completed' && "Your communication interview is under review."}
                {pipelineStage === 'HR Interview Scheduled' && "Check your email for the HR interview schedule!"}
                {pipelineStage === 'Offer Released' && "Congratulations! An offer has been released. Check your email."}
                {pipelineStage === 'Hired' && "Welcome to the team!"}
            </p>
        </div>

      </div>
    </div>
  );
}
