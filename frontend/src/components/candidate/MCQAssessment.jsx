import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, BookOpen, AlertTriangle, ArrowLeft, ArrowRight, Flag } from 'lucide-react';
import { apiCall } from '../../utils/api';
import CameraProctor from './CameraProctor';

export default function MCQAssessment({ addToast, onTimeUpdate }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [assessment, setAssessment] = useState(null);
  const [candidateProfile, setCandidateProfile] = useState(null);

  // MCQ state
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [markedForReview, setMarkedForReview] = useState({});

  // Timer state
  const [timeLeft, setTimeLeft] = useState(60 * 60); // Default 1 hour fallback
  const timerRef = useRef(null);
  const answersRef = useRef(answers);

  // Sync answersRef with answers state to avoid stale closure in timer timeout callback
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Load questions, candidate profile, and previous answers
  useEffect(() => {
    const loadAssessment = async () => {
      try {
        const assm = await apiCall('/api/candidate/assessment');
        setAssessment(assm);

        const mcqQuestions = assm.mcq_questions || [];
        setQuestions(mcqQuestions);

        // Fetch candidate profile details
        const profile = await apiCall('/api/candidate/profile');
        setCandidateProfile(profile);

        // Set standard duration
        const durationSec = (assm.duration_minutes || 90) * 60;

        // Start MCQ section and get timer
        const sectionRes = await apiCall('/api/candidate/start-section', 'POST', {
          assessment_id: assm.id,
          section: 'mcq'
        }).catch(() => null);

        let elapsedSec = 0;
        if (sectionRes && sectionRes.started_at) {
          const startTime = new Date(sectionRes.started_at).getTime();
          elapsedSec = Math.floor((Date.now() - startTime) / 1000);
        }

        // 25 minutes allocated for MCQ round
        const remaining = Math.max(0, (25 * 60) - elapsedSec);
        setTimeLeft(remaining);

        // Load saved answers
        const techData = await apiCall('/api/candidate/result').catch(() => null);
        if (techData && techData.answers) {
          setAnswers(techData.answers);
        }
      } catch (err) {
        addToast(err.message || 'Error loading technical questions', 'error');
        navigate('/candidate/dashboard');
      } finally {
        setLoading(false);
      }
    };
    loadAssessment();
  }, [navigate]);

  // Timer countdown
  useEffect(() => {
    if (loading) return;

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleTimeout();
          return 0;
        }
        if (onTimeUpdate) {
          onTimeUpdate(prev - 1);
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [loading]);

  const handleTimeout = () => {
    addToast('Time has expired! Submitting your MCQ round progress.', 'warning');
    saveAnswersToDb(answersRef.current, true);
  };

  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    const hStr = hrs > 0 ? `${hrs.toString().padStart(2, '0')}:` : '';
    return `${hStr}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleOptionSelect = async (option) => {
    const currentQuestion = questions[currentIndex];
    const questionId = currentQuestion.id || currentIndex + 1;

    const newAnswers = {
      ...answers,
      [questionId]: option
    };

    setAnswers(newAnswers);

    // Sync with database asynchronously to preserve progress
    try {
      await apiCall('/api/candidate/save-answer', 'POST', {
        assessment_id: assessment.id,
        answers: newAnswers
      });
    } catch (e) {
      console.warn('Auto-save failed, answer cached locally.', e);
    }
  };

  const toggleMarkReview = () => {
    const questionId = questions[currentIndex]?.id || currentIndex + 1;
    setMarkedForReview(prev => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  };

  const saveAnswersToDb = async (finalAnswers, proceed = false) => {
    try {
      await apiCall('/api/candidate/save-answer', 'POST', {
        assessment_id: assessment.id,
        answers: finalAnswers
      });

      if (proceed) {
        addToast('MCQ Round completed successfully. Proceeding to Coding Assessment...', 'success');
        navigate('/candidate/coding');
      }
    } catch (err) {
      addToast('Error saving final answers. Please try again.', 'error');
    }
  };

  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleNextSection = () => {
    setShowConfirmModal(true);
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#f8fafc',
        color: '#0f172a'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '3px solid rgba(255, 107, 0, 0.1)',
          borderTopColor: 'var(--primary)',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }}></div>
        <style dangerouslySetInnerHTML={{
          __html: `
          @keyframes spin { to { transform: rotate(360deg); } }
        `}} />
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#f8fafc',
        color: '#0f172a',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        textAlign: 'center'
      }}>
        <AlertTriangle size={48} color="var(--warning)" style={{ marginBottom: '16px' }} />
        <h2>No MCQ Questions Available</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
          This assessment does not contain MCQ questions. You can proceed directly to the Coding Round.
        </p>
        <button
          onClick={() => navigate('/candidate/coding')}
          style={{
            background: 'var(--grad-primary)',
            color: '#fff',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            padding: '12px 24px',
            cursor: 'pointer',
            fontWeight: '600'
          }}
        >
          Go to Coding Round
        </button>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const currentQuestionId = currentQuestion?.id || currentIndex + 1;
  const selectedOption = answers[currentQuestionId];
  const isMarked = markedForReview[currentQuestionId];

  return (
    <div className="assessment-light-theme" style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      background: 'var(--bg-primary)',
      color: 'var(--text-primary)',
      fontFamily: 'var(--font-sans)',
      overflow: 'hidden'
    }}>
      {/* Top Header */}
      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '16px 32px',
        background: 'var(--bg-panel)',
        borderBottom: '1px solid var(--border-color)',
        zIndex: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            background: 'rgba(255, 107, 0, 0.1)',
            color: 'var(--primary)',
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <BookOpen size={20} />
          </div>
          <div>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>
              Section 1 of 3
            </span>
            <h1 style={{ fontSize: '1.15rem', fontWeight: '800', margin: 0 }}>
              Technical MCQ Round
            </h1>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          {/* Submit round button */}
          <button
            onClick={handleNextSection}
            style={{
              background: 'var(--grad-primary)',
              color: '#fff',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              padding: '12px 24px',
              fontSize: '0.9rem',
              fontWeight: '700',
              cursor: 'pointer',
              boxShadow: 'var(--shadow-glow-accent)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            Submit MCQs & Next Round
            <ArrowRight size={16} />
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left Sidebar: Candidate details, camera feed, timer, navigator */}
        <aside style={{
          width: '340px',
          background: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border-color)',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          overflowY: 'auto'
        }}>
          {/* Candidate Profile Details */}
          <div style={{
            background: 'var(--bg-panel)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <h4 style={{ margin: '0 0 4px 0', fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Candidate Details
            </h4>
            <div style={{ fontSize: '0.95rem', fontWeight: '700' }}>{candidateProfile?.name || 'Loading...'}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>{candidateProfile?.email}</div>
          </div>

          {/* Embedded Camera Proctor widget */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <h4 style={{ margin: 0, fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Live Proctoring Feed
            </h4>
            <CameraProctor inline={true} />
          </div>

          {/* Timer & Progress */}
          <div style={{
            background: 'var(--bg-panel)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Time Remaining:</span>
              <div style={{
                fontFamily: 'monospace',
                fontSize: '1.1rem',
                fontWeight: '700',
                color: timeLeft < 300 ? '#ef4444' : 'var(--text-primary)'
              }}>
                {formatTime(timeLeft)}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Progress:</span>
              <span style={{ fontSize: '0.9rem', fontWeight: '700' }}>
                {Object.keys(answers).length} / {questions.length} answered
              </span>
            </div>
          </div>

          {/* Question Navigator */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h4 style={{ margin: 0, fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Question Navigator
            </h4>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 1fr)',
              gap: '8px'
            }}>
              {questions.map((q, idx) => {
                const qId = q.id || idx + 1;
                const hasAnswered = answers[qId] !== undefined;
                const isCurrent = idx === currentIndex;
                const isMarkedReview = markedForReview[qId];

                let bg = 'rgba(0,0,0,0.03)';
                let border = '1px solid var(--border-color)';
                let textColor = 'var(--text-secondary)';

                if (isCurrent) {
                  bg = 'rgba(255, 107, 0, 0.15)';
                  border = '1px solid var(--primary)';
                  textColor = 'var(--primary)';
                } else if (isMarkedReview) {
                  bg = 'rgba(168, 85, 247, 0.15)';
                  border = '1px solid #a855f7';
                  textColor = '#a855f7';
                } else if (hasAnswered) {
                  bg = 'rgba(16, 185, 129, 0.15)';
                  border = '1px solid var(--success)';
                  textColor = 'var(--success)';
                }

                return (
                  <button
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '8px',
                      background: bg,
                      border: border,
                      color: textColor,
                      fontWeight: '700',
                      fontSize: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all var(--transition-fast)'
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Legend */}
          <div style={{
            marginTop: 'auto',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            fontSize: '0.78rem',
            color: 'var(--text-secondary)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(0,0,0,0.03)', border: '1px solid var(--border-color)' }}></div>
              <span>Unanswered</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid var(--success)' }}></div>
              <span>Answered</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'rgba(168, 85, 247, 0.15)', border: '1px solid #a855f7' }}></div>
              <span>Marked for Review</span>
            </div>
          </div>
        </aside>

        {/* Center Panel: Question View & Instructions on Right */}
        <main style={{
          flex: 1,
          padding: '32px 40px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          background: 'var(--bg-primary)'
        }}>
          {/* Instructions Block */}
          <div style={{
            background: 'var(--bg-panel)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '16px 24px',
            color: 'var(--text-secondary)',
            fontSize: '0.88rem',
            lineHeight: '1.5',
            boxShadow: 'var(--shadow-sm)'
          }}>
            <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '4px' }}>
              Round Instructions:
            </strong>
            Please read each question carefully and select the single correct response from the options below. You can navigate between questions using the Question Navigator sidebar on the left, or the navigation buttons at the bottom. Do not exit fullscreen or change windows/tabs.
          </div>

          <div style={{ width: '100%', maxWidth: '720px', margin: '0 auto' }}>
            {/* Question Stem Card */}
            <div style={{
              background: 'var(--bg-panel)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              padding: '32px',
              marginBottom: '24px',
              position: 'relative',
              boxShadow: 'var(--shadow-sm)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <span style={{
                  fontSize: '0.8rem',
                  fontWeight: '700',
                  color: 'var(--primary)',
                  backgroundColor: 'rgba(255, 107, 0, 0.08)',
                  padding: '4px 10px',
                  borderRadius: '6px'
                }}>
                  Question {currentIndex + 1} of {questions.length}
                </span>

                <button
                  onClick={toggleMarkReview}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: isMarked ? '#a855f7' : 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.85rem',
                    fontWeight: '600'
                  }}
                >
                  <Flag size={16} fill={isMarked ? '#a855f7' : 'none'} color={isMarked ? '#a855f7' : 'currentColor'} />
                  {isMarked ? 'Marked for Review' : 'Mark for Review'}
                </button>
              </div>

              <p style={{
                fontSize: '1.15rem',
                fontWeight: '600',
                color: 'var(--text-primary)',
                lineHeight: '1.6',
                margin: 0,
                whiteSpace: 'pre-wrap'
              }}>
                {currentQuestion?.question}
              </p>
            </div>

            {/* Options List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '28px' }}>
              {(currentQuestion?.options || []).map((option, idx) => {
                const isSelected = selectedOption === option;

                return (
                  <button
                    key={idx}
                    onClick={() => handleOptionSelect(option)}
                    style={{
                      textAlign: 'left',
                      background: isSelected ? 'rgba(255, 107, 0, 0.05)' : 'var(--bg-panel)',
                      border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-color)'}`,
                      borderRadius: 'var(--radius-md)',
                      padding: '16px 20px',
                      color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)',
                      fontSize: '0.95rem',
                      fontWeight: isSelected ? '700' : '500',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '16px',
                      transition: 'all var(--transition-fast)',
                      boxShadow: 'var(--shadow-sm)'
                    }}
                  >
                    {/* Circle badge for option letter */}
                    <div style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: isSelected ? 'var(--primary)' : 'rgba(0,0,0,0.03)',
                      color: isSelected ? '#fff' : 'var(--text-secondary)',
                      fontSize: '0.82rem',
                      fontWeight: '700',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: isSelected ? 'none' : '1px solid var(--border-color)'
                    }}>
                      {String.fromCharCode(65 + idx)}
                    </div>
                    <span style={{ flex: 1 }}>{option}</span>
                  </button>
                );
              })}
            </div>

            {/* Navigation Bottom Controls */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid var(--border-color)',
              paddingTop: '20px'
            }}>
              <button
                onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                disabled={currentIndex === 0}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  color: currentIndex === 0 ? 'var(--text-muted)' : 'var(--text-secondary)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 18px',
                  cursor: currentIndex === 0 ? 'not-allowed' : 'pointer',
                  fontSize: '0.88rem',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <ArrowLeft size={16} />
                Previous Question
              </button>

              <button
                onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
                disabled={currentIndex === questions.length - 1}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  color: currentIndex === questions.length - 1 ? 'var(--text-muted)' : 'var(--text-secondary)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 18px',
                  cursor: currentIndex === questions.length - 1 ? 'not-allowed' : 'pointer',
                  fontSize: '0.88rem',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                Next Question
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </main>
      </div>
      {showConfirmModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '24px'
        }}>
          <div style={{
            background: 'var(--bg-panel, #ffffff)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-lg)',
            padding: '32px',
            maxWidth: '480px',
            width: '100%',
            boxShadow: 'var(--shadow-lg)',
            textAlign: 'center',
            color: 'var(--text-primary)'
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '800', margin: '0 0 12px 0' }}>
              Confirm Submission
            </h3>
            <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: '1.5', margin: '0 0 24px 0' }}>
              {questions.length - Object.keys(answers).length > 0
                ? `You have ${questions.length - Object.keys(answers).length} unanswered questions in this section. Are you sure you want to proceed to the coding section? You will not be able to return.`
                : 'Are you sure you want to submit your MCQ answers and proceed to the Coding round? You will not be able to return to this section.'}
            </p>
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
              <button
                onClick={() => setShowConfirmModal(false)}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-secondary)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 20px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  fontSize: '0.9rem'
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowConfirmModal(false);
                  saveAnswersToDb(answers, true);
                }}
                style={{
                  background: 'var(--grad-primary)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 24px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  fontSize: '0.9rem',
                  boxShadow: 'var(--shadow-glow-accent)'
                }}
              >
                Confirm & Proceed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
