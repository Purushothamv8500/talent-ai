import React, { useState, useEffect } from 'react';
import CodeEditor from './CodeEditor';
import { Clock, AlertTriangle } from 'lucide-react';
import { apiCall } from '../utils/api';

export default function TechnicalAssessment({ assessment, onComplete }) {
  const [timeLeft, setTimeLeft] = useState(45 * 60); // 45 minutes
  const [currentProblemIndex, setCurrentProblemIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fallback problems if API fails or doesn't provide them
  const problems = assessment?.problems || [
    {
      id: 1,
      title: "Two Sum",
      difficulty: "Easy",
      description: "Given an array of integers `nums` and an integer `target`, return indices of the two numbers such that they add up to `target`.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.\n\nYou can return the answer in any order.",
      language: "javascript",
      initialCode: "function twoSum(nums, target) {\n  // Write your code here\n  \n}"
    },
    {
      id: 2,
      title: "Valid Palindrome",
      difficulty: "Easy",
      description: "A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward.\n\nGiven a string s, return true if it is a palindrome, or false otherwise.",
      language: "javascript",
      initialCode: "function isPalindrome(s) {\n  // Write your code here\n  \n}"
    }
  ];

  const currentProblem = problems[currentProblemIndex];

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinalSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleCodeSubmit = (code) => {
    setAnswers({
      ...answers,
      [currentProblem.id]: code
    });
    
    if (currentProblemIndex < problems.length - 1) {
      setCurrentProblemIndex(prev => prev + 1);
    } else {
      handleFinalSubmit();
    }
  };

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    try {
      await apiCall('/api/assessments/submit', 'POST', {
        assessmentId: assessment?.id || 'demo-assessment',
        answers,
        timeRemaining: timeLeft
      });
      // Delay slightly for effect
      setTimeout(() => {
        onComplete();
      }, 1000);
    } catch (e) {
      console.error(e);
      // Fallback completion
      onComplete();
    }
  };

  if (isSubmitting) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-50">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
        <h2 className="text-xl font-bold text-gray-800">Submitting your assessment...</h2>
        <p className="text-gray-500 mt-2">Evaluating code efficiency and correctness.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <header className="flex justify-between items-center px-6 py-4 border-b border-gray-200 bg-white">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Technical Assessment</h1>
          <p className="text-sm text-gray-500">Problem {currentProblemIndex + 1} of {problems.length}</p>
        </div>
        <div className="flex items-center gap-6">
          <div className={`flex items-center gap-2 font-mono text-lg font-bold px-4 py-2 rounded-lg ${timeLeft < 300 ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-800'}`}>
            <Clock size={20} />
            {formatTime(timeLeft)}
          </div>
          <button 
            onClick={handleFinalSubmit}
            className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
          >
            End Test
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Panel: Problem Description */}
        <div className="w-1/3 border-r border-gray-200 bg-gray-50 p-6 overflow-y-auto flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <span className={`px-2 py-1 text-xs font-bold uppercase rounded ${
              currentProblem.difficulty === 'Easy' ? 'bg-green-100 text-green-700' :
              currentProblem.difficulty === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
              'bg-red-100 text-red-700'
            }`}>
              {currentProblem.difficulty}
            </span>
            <h2 className="text-2xl font-bold text-gray-900">{currentProblem.title}</h2>
          </div>
          
          <div className="prose prose-sm max-w-none text-gray-700 flex-1 whitespace-pre-wrap">
            {currentProblem.description}
          </div>
          
          <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4 flex gap-3 text-sm text-blue-800">
            <AlertTriangle className="flex-shrink-0" size={20} />
            <p>Your code will be evaluated against hidden test cases. Make sure to handle edge cases.</p>
          </div>
        </div>

        {/* Right Panel: Code Editor */}
        <div className="flex-1 p-4 bg-gray-100">
          <CodeEditor 
            key={currentProblem.id}
            initialCode={answers[currentProblem.id] || currentProblem.initialCode}
            language={currentProblem.language}
            onSubmit={handleCodeSubmit}
          />
        </div>
      </div>
    </div>
  );
}
