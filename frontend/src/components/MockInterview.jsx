import { useState, useEffect, useRef } from 'react';
import { apiCall } from '../utils/api';

const MCQ_BANK = {
  'React': [
    {
      question: "Which hook should be used to memoize a computation-heavy function in React?",
      options: ["useMemo", "useCallback", "useEffect", "useRef"],
      answer: 0,
      explanation: "useMemo returns a memoized value, while useCallback returns a memoized function."
    },
    {
      question: "In React's concurrent rendering, what is the purpose of the startTransition API?",
      options: [
        "To mark updates as non-blocking transition updates, keeping the UI responsive",
        "To switch CSS transitions on and off",
        "To force immediate execution of synchronous code blocks",
        "To restart a failed component lifecycle tree"
      ],
      answer: 1,
      explanation: "startTransition lets you mark updates as transitions, which can be interrupted by more urgent updates like user inputs."
    }
  ],
  'TypeScript': [
    {
      question: "Which keyword is used in TypeScript to extract the element type of an array or type query?",
      options: ["typeof", "keyof", "infer", "extends"],
      answer: 2,
      explanation: "The 'infer' keyword is used inside conditional types to introduce a type variable that is inferred within the true branch."
    },
    {
      question: "What does the 'unknown' type represent in TypeScript?",
      options: [
        "It is identical to the 'any' type",
        "A type-safe counterpart to 'any' that requires a type assertion or guard before operations can be performed",
        "A type that can never occur or be assigned a value",
        "A type used exclusively for functions that do not return"
      ],
      answer: 1,
      explanation: "The 'unknown' type represents any value, but unlike 'any', you cannot access properties or invoke methods on it without narrowing the type first."
    }
  ],
  'Go': [
    {
      question: "How do you achieve concurrent execution in Golang?",
      options: [
        "By spawning operating system threads manually",
        "Using the 'go' keyword before a function call to start a goroutine",
        "By calling runtime.Spawn()",
        "Go does not support concurrent execution natively"
      ],
      answer: 1,
      explanation: "Goroutines are lightweight threads managed by the Go runtime, started by prefixing a function call with the 'go' keyword."
    },
    {
      question: "What is the zero value of a slice in Go?",
      options: ["[]", "nil", "empty", "undefined"],
      answer: 1,
      explanation: "A slice type is a reference type, and its default zero value is 'nil'."
    }
  ],
  'Node.js': [
    {
      question: "What event loop phase is responsible for executing setImmediate callbacks in Node.js?",
      options: ["Poll", "Check", "Close callbacks", "Timers"],
      answer: 1,
      explanation: "The check phase of the Node.js event loop is where callbacks registered with setImmediate are executed."
    },
    {
      question: "Which mechanism in Node.js handles streaming large datasets efficiently without memory bottlenecks?",
      options: ["Buffers", "Streams", "Promises", "Child Processes"],
      answer: 1,
      explanation: "Streams allow reading and writing data chunk-by-chunk in a continuous flow, which is memory efficient."
    }
  ],
  'Python': [
    {
      question: "Which of the following is true about Python's Global Interpreter Lock (GIL)?",
      options: [
        "It prevents multiple threads from executing Python bytecodes at once in a single process",
        "It makes multi-threaded applications run faster on multi-core processors",
        "It is used to lock database access for safety",
        "It was removed completely in Python 3.0"
      ],
      answer: 0,
      explanation: "The GIL is a mutex that protects access to Python objects, preventing multiple threads from executing Python bytecodes at the same time."
    }
  ],
  'Docker': [
    {
      question: "What is the difference between a Docker image and a Docker container?",
      options: [
        "A container is a read-only template, whereas an image is a running instance",
        "An image is a read-only template used to create containers, while a container is a runnable instance of an image",
        "Images are used locally, while containers only run in production clouds",
        "There is no difference; they are synonyms"
      ],
      answer: 1,
      explanation: "Images are packaged build templates, and containers are isolated live instances spawned from those templates."
    }
  ],
  'Figma': [
    {
      question: "What is the primary benefit of using Auto Layout in Figma?",
      options: [
        "To automatically generate CSS code",
        "To create dynamic frames that grow or shrink as content changes, adapting to different screen sizes",
        "To compile prototype transitions faster",
        "To automatically choose color schemes"
      ],
      answer: 1,
      explanation: "Auto Layout allows UI elements to adjust their width, height, and alignment dynamically as children or text are edited."
    }
  ],
  'SQL': [
    {
      question: "Which SQL join returns all rows from the left table and matched rows from the right table?",
      options: ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "FULL OUTER JOIN"],
      answer: 1,
      explanation: "A LEFT OUTER JOIN (or LEFT JOIN) fetches all rows from the left table and the matching rows from the right table."
    }
  ],
  'AWS': [
    {
      question: "Which AWS service is specifically designed for container orchestration and is fully managed?",
      options: ["EC2", "ECS/EKS", "S3", "Lambda"],
      answer: 1,
      explanation: "Amazon ECS (Elastic Container Service) and EKS (Elastic Kubernetes Service) are the primary managed container orchestration platforms on AWS."
    }
  ],
  'Kubernetes': [
    {
      question: "What is the smallest deployable unit in Kubernetes?",
      options: ["Container", "Pod", "Service", "Deployment"],
      answer: 1,
      explanation: "A Pod represents a single instance of a running process in your cluster, and is the smallest unit of deployment."
    }
  ]
};

const FALLBACK_QUESTIONS = {
  'Engineering': [
    {
      question: "Which of the following data structures offers O(1) average time complexity for insertions and lookups?",
      options: ["Binary Search Tree", "Hash Table", "Doubly Linked List", "Queue"],
      answer: 1,
      explanation: "Hash tables store key-value pairs using a hash function, allowing O(1) average-time lookups and insertions."
    },
    {
      question: "What does the HTTP status code 403 represent?",
      options: ["Unauthorized (authentication required)", "Forbidden (insufficient permissions)", "Not Found", "Internal Server Error"],
      answer: 1,
      explanation: "HTTP 403 Forbidden indicates the server understands the request but refuses to authorize it due to permission issues."
    },
    {
      question: "What is the main advantage of using an index on a database column?",
      options: [
        "It speeds up data retrieval queries",
        "It reduces database file sizes",
        "It increases the speed of INSERT operations",
        "It automatically encrypts the column data"
      ],
      answer: 0,
      explanation: "Database indexes speed up search queries (SELECT) at the cost of slight overhead on write operations (INSERT/UPDATE)."
    },
    {
      question: "What does the 'Dry' (DRY) software design principle stand for?",
      options: ["Don't Repeat Yourself", "Do Repeat Yourself", "Data Redundancy Yield", "Deploy Ready Yesterday"],
      answer: 0,
      explanation: "DRY stands for 'Don't Repeat Yourself', aiming to reduce duplication of code patterns and logical paths."
    },
    {
      question: "In version control (Git), what is the difference between git merge and git rebase?",
      options: [
        "Merge creates a commit merging branches, Rebase rewires the commit history on top of the base tip",
        "Merge deletes the branch, Rebase renames it",
        "Rebase can only be used on remote repositories",
        "There is no difference in history outcomes"
      ],
      answer: 0,
      explanation: "Merge preserves the historical commits with a merge commit, while rebase rewrites the commit history to maintain a linear flow."
    }
  ],
  'Product': [
    {
      question: "Which metric represents the total revenue a business expects to earn from a single customer over time?",
      options: ["CAC (Customer Acquisition Cost)", "LTV (Customer Lifetime Value)", "NPS (Net Promoter Score)", "MRR (Monthly Recurring Revenue)"],
      answer: 1,
      explanation: "Customer Lifetime Value (LTV) estimates the total value a customer brings to the company throughout their engagement."
    },
    {
      question: "What is the primary focus of an Agile sprint review?",
      options: [
        "To review the budget and allocations",
        "To demonstrate the working software increment to stakeholders and gather feedback",
        "To plan the tasks for the next two sprints",
        "To conduct performance reviews for individual team members"
      ],
      answer: 1,
      explanation: "A sprint review is held at the end of the sprint to show what was built (the product increment) and gather stakeholder input."
    }
  ],
  'Design': [
    {
      question: "What does UX stand for, and what is its primary focus?",
      options: [
        "User Experience; focusing on how easy and pleasant a product is to interact with",
        "User Extension; focusing on accessibility tools for desktops",
        "Unique eXpression; focusing on visual illustration styles",
        "Universal eXchange; focusing on standard component sharing"
      ],
      answer: 0,
      explanation: "UX stands for User Experience, which covers all aspects of the end-user's interaction with the company, its services, and products."
    }
  ],
  'Marketing': [
    {
      question: "In digital marketing, what does CAC stand for?",
      options: ["Customer Acquisition Cost", "Click Activation Count", "Content Advertising Cost", "Campaign Analysis Chart"],
      answer: 0,
      explanation: "CAC stands for Customer Acquisition Cost, representing the total marketing spend required to acquire a new customer."
    }
  ],
  'Data Science': [
    {
      question: "What is the primary danger of overfitting a machine learning model?",
      options: [
        "The model performs poorly on training data",
        "The model performs exceptionally on training data but generalizes poorly to unseen test data",
        "The training time becomes infinitely long",
        "The model uses less memory than required"
      ],
      answer: 1,
      explanation: "Overfitting occurs when a model learns the noise and details of the training data to the extent that it hurts its performance on new, unseen data."
    }
  ]
};

const generateMCQQuestions = (job) => {
  const questionsList = [];
  let jobSkills = [];
  if (job && job.skills) {
    try {
      jobSkills = typeof job.skills === 'string' ? JSON.parse(job.skills) : job.skills;
    } catch (e) {
      if (typeof job.skills === 'string') {
        jobSkills = job.skills.split(',').map(s => s.trim());
      }
    }
  }

  jobSkills.forEach(skill => {
    const matchedKey = Object.keys(MCQ_BANK).find(k => k.toLowerCase() === skill.toLowerCase());
    if (matchedKey && MCQ_BANK[matchedKey]) {
      MCQ_BANK[matchedKey].forEach(q => {
        if (!questionsList.some(item => item.question === q.question)) {
          questionsList.push(q);
        }
      });
    }
  });

  const dept = (job && job.department) || 'Engineering';
  const fallbacks = FALLBACK_QUESTIONS[dept] || FALLBACK_QUESTIONS['Engineering'];
  
  for (let i = 0; i < fallbacks.length && questionsList.length < 5; i++) {
    const q = fallbacks[i];
    if (!questionsList.some(item => item.question === q.question)) {
      questionsList.push(q);
    }
  }

  if (questionsList.length < 5) {
    const generalFallbacks = FALLBACK_QUESTIONS['Engineering'];
    for (let i = 0; i < generalFallbacks.length && questionsList.length < 5; i++) {
      const q = generalFallbacks[i];
      if (!questionsList.some(item => item.question === q.question)) {
        questionsList.push(q);
      }
    }
  }

  const shuffled = [...questionsList].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, 5);
};

export default function MockInterview({ selectedJob, onResetJob, addToast }) {
  const [stage, setStage] = useState('setup'); // 'setup' | 'initializing' | 'interviewing' | 'assessment-intro' | 'assessment-testing' | 'analyzing'
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [response, setResponse] = useState('');
  const [userAnswers, setUserAnswers] = useState([]);
  const [cameraActive, setCameraActive] = useState(false);
  
  // Media device streams & error mapping
  const [mediaStream, setMediaStream] = useState(null);
  const [mediaError, setMediaError] = useState('');
  const [mediaLoading, setMediaLoading] = useState(false);

  // Web Audio levels visualizer state
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [isMicMuted, setIsMicMuted] = useState(false);

  // MediaRecorder audio storage
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [recordedChunks, setRecordedChunks] = useState([]);
  const [answerDuration, setAnswerDuration] = useState(0);

  // Dynamic questions list
  const [questions, setQuestions] = useState([]);

  // Timers
  const [timer, setTimer] = useState(60); // 60s question duration limit

  // Scores reports
  const [reportResult, setReportResult] = useState(null);
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [loaderMessage, setLoaderMessage] = useState('');

  // Technical Assessment States
  const [assessmentQuestions, setAssessmentQuestions] = useState([]);
  const [currentAssessmentIndex, setCurrentAssessmentIndex] = useState(0);
  const [selectedMCQOption, setSelectedMCQOption] = useState(null);
  const [candidateMCQAnswers, setCandidateMCQAnswers] = useState([]);
  const [assessmentTimer, setAssessmentTimer] = useState(30); // 30s per MCQ
  const [isTranscribing, setIsTranscribing] = useState(false);

  const videoRef = useRef(null);
  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const durationTimerRef = useRef(null);
  const audioContextRef = useRef(null);
  const isRecordingRef = useRef(false);
  const accumulatedTranscriptRef = useRef('');
  const latestTranscriptRef = useRef('');
  const abortTimeoutRef = useRef(null);

  const roleName = selectedJob ? selectedJob.title : 'Senior Developer';
  const experienceLevel = selectedJob ? selectedJob.experience : 'Senior-level';
  
  let skills = ['React', 'TypeScript'];
  if (selectedJob && selectedJob.skills) {
    try {
      skills = typeof selectedJob.skills === 'string' ? JSON.parse(selectedJob.skills) : selectedJob.skills;
    } catch (e) {
      if (typeof selectedJob.skills === 'string') {
        skills = selectedJob.skills.split(',').map(s => s.trim());
      }
    }
  }

  // Initialize dynamic questions
  useEffect(() => {
    if (selectedJob) {
      const generatedQuestions = [
        `Explain how you would design a system architecture that implements ${skills[0]} and fits our criteria.`,
        `Describe a challenging experience you faced working with ${skills[1] || 'modern frameworks'} and how you resolved the bottlenecks.`,
        `How do you handle testing, debugging, and code coverage in a high-traffic deployment using ${skills.join(', ')}?`
      ];
      setQuestions(generatedQuestions);
    } else {
      setQuestions([
        "Explain the differences between state and props in React, and when you would use Redux or Context API instead of local state?",
        "Describe a time when you had to optimize the performance of a slow web application. What profiling tools did you use?",
        "How do you handle asynchronous operations in JavaScript, and what are the main differences between Promises and Async/Await?"
      ]);
    }
  }, [selectedJob]);

  // Handle countdown timer (max 60s per question)
  useEffect(() => {
    if (stage === 'interviewing') {
      setTimer(60);
      if (timerRef.current) clearInterval(timerRef.current);
      
      timerRef.current = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            handleAutoSubmit();
            return 60;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [stage, currentQuestionIndex]);

  // Handle countdown timer for technical assessment questions (30s per question)
  useEffect(() => {
    let interval = null;
    if (stage === 'assessment-testing') {
      setAssessmentTimer(30);
      interval = setInterval(() => {
        setAssessmentTimer(prev => {
          if (prev <= 1) {
            handleMCQSubmit(true);
            return 30;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [stage, currentAssessmentIndex]);

  // Save active interview state to sessionStorage to prevent data loss on tab switch or page refresh
  useEffect(() => {
    if (stage === 'interviewing' || stage === 'assessment-intro' || stage === 'assessment-testing') {
      const interviewSessionState = {
        stage,
        currentQuestionIndex,
        userAnswers,
        selectedJob,
        assessmentQuestions,
        currentAssessmentIndex,
        candidateMCQAnswers
      };
      sessionStorage.setItem('talent_ai_interview_state', JSON.stringify(interviewSessionState));
    }
  }, [stage, currentQuestionIndex, userAnswers, selectedJob, assessmentQuestions, currentAssessmentIndex, candidateMCQAnswers]);

  // Handle document visibility change (tab switching) to save state immediately
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        const interviewSessionState = {
          stage,
          currentQuestionIndex,
          userAnswers,
          selectedJob,
          assessmentQuestions,
          currentAssessmentIndex,
          candidateMCQAnswers
        };
        sessionStorage.setItem('talent_ai_interview_state', JSON.stringify(interviewSessionState));
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [stage, currentQuestionIndex, userAnswers, selectedJob, assessmentQuestions, currentAssessmentIndex, candidateMCQAnswers]);

  // Restore state on mount
  useEffect(() => {
    const savedState = sessionStorage.getItem('talent_ai_interview_state');
    if (savedState) {
      try {
        const parsed = JSON.parse(savedState);
        if (parsed.selectedJob && selectedJob && parsed.selectedJob.id === selectedJob.id) {
          setStage(parsed.stage);
          setCurrentQuestionIndex(parsed.currentQuestionIndex);
          setUserAnswers(parsed.userAnswers);
          if (parsed.assessmentQuestions) setAssessmentQuestions(parsed.assessmentQuestions);
          if (parsed.currentAssessmentIndex !== undefined) setCurrentAssessmentIndex(parsed.currentAssessmentIndex);
          if (parsed.candidateMCQAnswers) setCandidateMCQAnswers(parsed.candidateMCQAnswers);
        }
      } catch (e) {
        console.error('Failed to restore interview state:', e);
      }
    }
  }, []);

  const handleMCQSubmit = (isTimeout = false) => {
    const selectedAnswer = isTimeout ? null : selectedMCQOption;
    const nextMCQAnswers = [...candidateMCQAnswers, selectedAnswer];
    setCandidateMCQAnswers(nextMCQAnswers);
    setSelectedMCQOption(null);

    if (currentAssessmentIndex < assessmentQuestions.length - 1) {
      setCurrentAssessmentIndex(prev => prev + 1);
    } else {
      let correctCount = 0;
      assessmentQuestions.forEach((q, idx) => {
        if (nextMCQAnswers[idx] === q.answer) {
          correctCount++;
        }
      });
      const mcqScore = Math.round((correctCount / assessmentQuestions.length) * 100);

      setStage('analyzing');
      sessionStorage.removeItem('talent_ai_interview_state');
      handleGenerateReport(userAnswers, mcqScore, assessmentQuestions, nextMCQAnswers);
    }
  };

  // Clean up media assets on unmount
  useEffect(() => {
    return () => {
      stopMediaStream();
      cleanupAudioContext();
      if (timerRef.current) clearInterval(timerRef.current);
      if (durationTimerRef.current) clearInterval(durationTimerRef.current);
    };
  }, [mediaStream]);

  const stopMediaStream = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach(track => track.stop());
      setMediaStream(null);
    }
  };

  const cleanupAudioContext = () => {
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch (e) {}
      audioContextRef.current = null;
    }
  };

  // Start media setup and permissions requests
  async function handleStartInterviewAccess() {
    setStage('initializing');
    setLoaderMessage('Starting Interview...');
    setMediaError('');
    setMediaLoading(true);
    cleanupAudioContext();

    try {
      // 1. Request permissions for Camera and Microphone
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      
      setMediaStream(stream);
      setStage('interviewing');
      setCameraActive(true);
      setCurrentQuestionIndex(0);
      setResponse('');
      setUserAnswers([]);

      // Bind local video source
      setTimeout(() => {
        if (videoRef.current && stream) {
          videoRef.current.srcObject = stream;
        }
      }, 100);

      // 2. Set up live volume indicators (AudioContext / AnalyserNode)
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        const audioCtx = new AudioContextClass();
        const analyser = audioCtx.createAnalyser();
        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);
        analyser.fftSize = 32;
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        audioContextRef.current = audioCtx;

        const checkVolume = () => {
          if (!stream.active) return;
          analyser.getByteFrequencyData(dataArray);
          
          // Check if mic tracks are enabled
          const micTrack = stream.getAudioTracks()[0];
          const isMuted = !micTrack || !micTrack.enabled || micTrack.muted;
          setIsMicMuted(isMuted);

          if (isMuted) {
            setVolumeLevel(0);
          } else {
            let sum = 0;
            for (let i = 0; i < bufferLength; i++) {
              sum += dataArray[i];
            }
            setVolumeLevel(sum / bufferLength); // updates visualizer state
          }
          requestAnimationFrame(checkVolume);
        };
        checkVolume();

      } catch (e) {
        console.error('Audio level visualizer initialization failed:', e);
      }

      // Automatically trigger recording for the first question
      setTimeout(() => {
        startRecordingSession(stream);
      }, 500);

    } catch (err) {
      console.error('Permissions request failed:', err);
      stopMediaStream();
      setStage('setup');

      // Map device absence vs permission denials
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasWebcam = devices.some(d => d.kind === 'videoinput');
        const hasMic = devices.some(d => d.kind === 'audioinput');

        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setMediaError('Please allow camera and microphone permissions.');
        } else if (!hasWebcam) {
          setMediaError('No camera detected. Please connect a webcam and try again.');
        } else if (!hasMic) {
          setMediaError('Microphone access is required for the interview.');
        } else {
          setMediaError('Please allow camera and microphone permissions.');
        }
      } catch (e) {
        setMediaError('Please allow camera and microphone permissions.');
      }
    } finally {
      setMediaLoading(false);
    }
  }

  // Handle manual edits to response textarea
  const handleResponseChange = (e) => {
    const value = e.target.value;
    setResponse(value);
    latestTranscriptRef.current = value;
    accumulatedTranscriptRef.current = value;

    if (abortTimeoutRef.current) {
      clearTimeout(abortTimeoutRef.current);
    }

    abortTimeoutRef.current = setTimeout(() => {
      if (recognitionRef.current && isRecordingRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (err) {
          console.error('Failed to abort speech recognition on manual edit:', err);
        }
      }
    }, 500);
  };

  // MediaRecorder triggers
  function startRecordingSession(stream) {
    if (!stream) return;
    
    setResponse('');
    accumulatedTranscriptRef.current = '';
    latestTranscriptRef.current = '';
    setAnswerDuration(0);
    setRecordedChunks([]);

    // Filter to audio-only track stream to prevent browser NotSupportedError when recording a stream that contains video tracks
    let audioStream = stream;
    try {
      const audioTracks = stream.getAudioTracks();
      if (audioTracks && audioTracks.length > 0) {
        audioStream = new MediaStream(audioTracks);
      }
    } catch (e) {
      console.warn('Failed to extract audio tracks from stream:', e);
    }

    let recorderStarted = false;
    let recorder = null;

    try {
      let options = {};
      const mimeTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/ogg',
        'audio/wav',
        'audio/mp4',
        'audio/mpeg',
        'audio/aac'
      ];
      let supportedType = '';
      for (const type of mimeTypes) {
        if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(type)) {
          supportedType = type;
          break;
        }
      }
      if (supportedType) {
        options.mimeType = supportedType;
      }

      recorder = new MediaRecorder(audioStream, options);
    } catch (err) {
      console.warn('MediaRecorder init with options failed, trying default options:', err);
      try {
        recorder = new MediaRecorder(audioStream);
      } catch (e2) {
        console.error('MediaRecorder init failed completely:', e2);
        addToast('Audio recording is not supported in this browser.', 'error');
      }
    }

    if (recorder) {
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const mimeType = chunks[0]?.type || recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: mimeType });
        setRecordedChunks(chunks);

        const localTranscriptFallback = latestTranscriptRef.current;
        setIsTranscribing(true);
        setResponse('⏳ Processing Response...');

        const fetchWithRetry = async (retries = 2, delay = 1000) => {
          const token = localStorage.getItem('token');
          const formData = new FormData();
          formData.append('audio', blob, 'audio.webm');

          try {
            const res = await fetch('/api/transcribe', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`
              },
              body: formData
            });

            if (!res.ok) {
              throw new Error(`Server returned status ${res.status}`);
            }
            return await res.json();
          } catch (err) {
            if (retries > 0) {
              await new Promise(resolve => setTimeout(resolve, delay));
              return fetchWithRetry(retries - 1, delay);
            }
            throw err;
          }
        };

        try {
          const data = await fetchWithRetry();
          const finalVal = data.text || '';
          setResponse(finalVal);
          latestTranscriptRef.current = finalVal;
          accumulatedTranscriptRef.current = finalVal;
        } catch (err) {
          console.warn('Whisper transcription failed. Using local transcription fallback.', err);
          setResponse(localTranscriptFallback);
          latestTranscriptRef.current = localTranscriptFallback;
          accumulatedTranscriptRef.current = localTranscriptFallback;
        } finally {
          setIsTranscribing(false);
        }
      };

      try {
        recorder.start(1000);
        setMediaRecorder(recorder);
        recorderStarted = true;
      } catch (err) {
        console.error('Failed to start MediaRecorder:', err);
        addToast('Could not start audio recorder.', 'error');
      }
    }

    // Set recording state to true if either mediaRecorder or speechRecognition is available
    const SpeechRecognitionClass = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (recorderStarted || SpeechRecognitionClass) {
      setIsRecording(true);
      isRecordingRef.current = true;
    } else {
      setIsRecording(false);
      isRecordingRef.current = false;
      addToast('Audio recording and Speech Recognition are not supported in this browser.', 'error');
      return;
    }

    // Initialize SpeechRecognition separately with a short timeout to let resources release
    if (SpeechRecognitionClass) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {}
        recognitionRef.current = null;
      }

      setTimeout(() => {
        if (!isRecordingRef.current) return;

        try {
          const rec = new SpeechRecognitionClass();
          rec.continuous = true;
          rec.interimResults = true;
          rec.lang = 'en-US';
          
          rec.onresult = (e) => {
            let sessionTranscript = '';
            for (let i = 0; i < e.results.length; i++) {
              sessionTranscript += e.results[i][0].transcript;
            }

            const prev = accumulatedTranscriptRef.current;
            let combined = prev;
            if (prev && sessionTranscript) {
              const needsSpace = !prev.endsWith(' ') && !sessionTranscript.startsWith(' ');
              combined = prev + (needsSpace ? ' ' : '') + sessionTranscript;
            } else {
              combined = prev || sessionTranscript;
            }

            setResponse(combined);
            latestTranscriptRef.current = combined;
          };

          rec.onerror = (e) => {
            console.error('Speech recognition error:', e.error);
          };

          rec.onend = () => {
            if (isRecordingRef.current) {
              accumulatedTranscriptRef.current = latestTranscriptRef.current;
              setTimeout(() => {
                if (isRecordingRef.current) {
                  try {
                    rec.start();
                  } catch (err) {
                    console.error('Failed to restart speech recognition on end:', err);
                  }
                }
              }, 100);
            }
          };

          recognitionRef.current = rec;
          rec.start();
        } catch (e) {
          console.error('Failed to initialize or start speech recognition:', e);
        }
      }, 100);
    }

    if (durationTimerRef.current) clearInterval(durationTimerRef.current);
    durationTimerRef.current = setInterval(() => {
      setAnswerDuration(prev => {
        if (prev >= 59) {
          clearInterval(durationTimerRef.current);
          return 60;
        }
        return prev + 1;
      });
    }, 1000);
  }

  function stopRecordingSession() {
    setIsRecording(false);
    isRecordingRef.current = false;

    if (abortTimeoutRef.current) {
      clearTimeout(abortTimeoutRef.current);
    }

    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      try {
        mediaRecorder.stop();
      } catch (e) {}
    }
    
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch (e) {}
      recognitionRef.current = null;
    }

    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current);
    }
  }

  // Automatically submit answer when 60s timer expires
  function handleAutoSubmit() {
    stopRecordingSession();
    submitCurrentAnswer(true);
  }

  // Manual submission trigger
  function handleManualSubmit() {
    if (isRecording) {
      stopRecordingSession();
      addToast('Stopping recording and transcribing...', 'info');
      return;
    }

    if (isTranscribing) {
      addToast('Please wait for the transcription to finish.', 'warning');
      return;
    }

    const trimmedResponse = response.trim();
    if (!trimmedResponse || trimmedResponse === 'Transcribing your speech using Whisper AI...') {
      addToast('Please record or enter a response.', 'error');
      return;
    }

    if (answerDuration < 5) {
      addToast('Your response must be at least 5 seconds long.', 'error');
      return;
    }

    submitCurrentAnswer(false);
  }

  function submitCurrentAnswer(isAuto = false) {
    const finalAnswer = response.trim() || 'No response recorded.';
    const nextAnswers = [...userAnswers, finalAnswer];
    setUserAnswers(nextAnswers);

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setTimeout(() => {
        if (mediaStream) startRecordingSession(mediaStream);
      }, 300);
    } else {
      stopMediaStream();
      cleanupAudioContext();
      
      const mcqs = generateMCQQuestions(selectedJob);
      setAssessmentQuestions(mcqs);
      setCurrentAssessmentIndex(0);
      setSelectedMCQOption(null);
      setCandidateMCQAnswers([]);
      
      setStage('assessment-intro');
    }
  }

  async function handleGenerateReport(finalAnswers, mcqScoreVal, mcqQuestionsVal, mcqAnswersVal) {
    setIsSavingReport(true);
    setLoaderMessage('🤖 Analyzing Response...');

    try {
      const payload = {
        jobId: selectedJob ? selectedJob.id : null,
        questions,
        answers: finalAnswers,
        mcqScore: mcqScoreVal,
        mcqQuestions: mcqQuestionsVal,
        mcqAnswers: mcqAnswersVal
      };

      const data = await apiCall('/api/interviews/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      setReportResult(data.report);
    } catch (err) {
      console.error('Failed to generate report:', err);
      setReportResult(null);
    } finally {
      setIsSavingReport(false);
    }
  }

  const downloadReportFile = () => {
    if (!reportResult) {
      addToast('Interview analysis incomplete.', 'error');
      return;
    }

    let reportText = `
TALENTAI SCREENING EVALUATION REPORT
==========================================
Role: ${roleName}
Experience Requirement: ${experienceLevel}
Overall Recommendation Score: ${reportResult.overall_score}%
Status Recommendation: ${reportResult.ai_recommendation}
Date Evaluated: ${new Date(reportResult.created_at).toLocaleDateString()}
==========================================
ANALYSIS GRADES DETAILED:
- Technical Competency: ${reportResult.technical_score}%
- Verbal Communication: ${reportResult.communication_score}%
- Speaking Confidence: ${reportResult.confidence_score}%
- Behavioral Adaptability: ${reportResult.behavioral_score}%
`.trim();

    if (reportResult.mcq_score !== undefined && reportResult.mcq_score !== null) {
      reportText += `\n- Technical MCQ Exam: ${reportResult.mcq_score}%`;
    }

    reportText += `\n\nBEHAVIORAL ASSESSMENT SUMMARY:\n${reportResult.behavioral_assessment}\n\n==========================================\nFULL CANDIDATE TRANSCRIPTS:`;
    
    questions.forEach((q, idx) => {
      reportText += `\n\nQ${idx + 1}: ${q}\nResponse: ${reportResult.answers[idx]}`;
    });

    if (reportResult.mcq_questions && reportResult.mcq_answers) {
      reportText += `\n\n==========================================\nTECHNICAL EXAM DETAILS:`;
      reportResult.mcq_questions.forEach((q, idx) => {
        const isCorrect = reportResult.mcq_answers[idx] === q.answer;
        const candidateOpt = q.options[reportResult.mcq_answers[idx]] || 'None (Timeout)';
        const correctOpt = q.options[q.answer];
        reportText += `\n\nQ${idx + 1}: ${q.question}\nYour Answer: ${candidateOpt} [${isCorrect ? 'CORRECT' : 'INCORRECT'}]\nCorrect Answer: ${correctOpt}\nExplanation: ${q.explanation}`;
      });
    }

    reportText += `\n\n==========================================\nGenerated by TalentAI Evidential Screening.`;

    const blob = new Blob([reportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TalentAI_Report_${roleName.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    addToast('Report downloaded successfully!', 'success');
  };

  return (
    <div className="container animate-fade-in">
      
      {stage === 'setup' && (
        <div className="glass-card" style={{ maxWidth: '640px', margin: '40px auto', padding: '40px', textAlign: 'center' }}>
          <div className="feature-icon-wrapper" style={{ margin: '0 auto 24px auto' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
              <line x1="12" y1="19" x2="12" y2="22" />
            </svg>
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '800', marginBottom: '8px' }}>AI Interview Practice Simulator</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
            You are practicing for the role of <strong style={{ color: 'var(--text-primary)' }}>{roleName}</strong> ({experienceLevel}).
          </p>

          {mediaError && (
            <div style={{ 
              background: 'rgba(239, 68, 68, 0.1)', 
              border: '1px solid #ef4444', 
              padding: '16px', 
              borderRadius: 'var(--radius-md)', 
              color: '#ef4444',
              fontWeight: '600',
              fontSize: '0.9rem',
              marginBottom: '24px',
              textAlign: 'left'
            }}>
              <p>{mediaError}</p>
              <button 
                className="btn btn-outline" 
                style={{ marginTop: '12px', padding: '6px 12px', fontSize: '0.8rem', borderColor: '#ef4444', color: '#ef4444' }}
                onClick={handleStartInterviewAccess}
              >
                Retry Permission Access
              </button>
            </div>
          )}

          <div style={{ textAlign: 'left', background: 'rgba(255, 255, 255, 0.02)', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '32px' }}>
            <h4 style={{ fontWeight: '700', marginBottom: '12px', color: 'var(--text-primary)' }}>Session Details:</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              <li style={{ display: 'flex', gap: '8px' }}>
                <span style={{ color: 'var(--success)' }}>✓</span> 3 Dynamic questions customized to your target skills.
              </li>
              <li style={{ display: 'flex', gap: '8px' }}>
                <span style={{ color: 'var(--success)' }}>✓</span> Real-time speech-to-text with transcription editing.
              </li>
              <li style={{ display: 'flex', gap: '8px' }}>
                <span style={{ color: 'var(--success)' }}>✓</span> Live volume visualizer and speaking pacing checks.
              </li>
            </ul>
          </div>

          <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={handleStartInterviewAccess}>
              Start Practice Session
            </button>
            {selectedJob && (
              <button className="btn btn-secondary" onClick={() => {
                sessionStorage.removeItem('talent_ai_interview_state');
                onResetJob();
              }}>
                Change Role
              </button>
            )}
          </div>
        </div>
      )}

      {stage === 'initializing' && (
        <div className="glass-card" style={{ maxWidth: '480px', margin: '80px auto', padding: '40px', textAlign: 'center' }}>
          <div className="scanner-bar-visual" style={{ width: '150px', margin: '0 auto 20px auto' }}></div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '800' }}>{loaderMessage}</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '8px' }}>Requesting media device streaming access...</p>
        </div>
      )}

      {stage === 'interviewing' && (
        <div className="interview-layout">
          {/* Main stage with camera feed and volume levels */}
          <div className="interview-stage">
            <div className="video-simulation-card" style={{ position: 'relative' }}>
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
              />

              {/* Mute alert warnings */}
              {isMicMuted && (
                <div style={{ position: 'absolute', top: '16px', right: '16px', background: 'rgba(239, 68, 68, 0.9)', color: '#fff', fontSize: '0.75rem', fontWeight: '700', padding: '6px 12px', borderRadius: '4px', zIndex: 10 }}>
                  MICROPHONE MUTED
                </div>
              )}

              {/* Status indicator */}
              <div style={{ position: 'absolute', top: '16px', left: '16px', display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(0,0,0,0.6)', padding: '6px 12px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: '700', zIndex: 10 }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: isRecording ? 'var(--danger)' : isTranscribing ? 'var(--primary)' : response.trim() ? 'var(--success)' : 'orange', display: 'inline-block', animation: (isRecording || isTranscribing) ? 'pulseRing 1.5s infinite' : 'none' }}></span>
                {isRecording ? '🎤 Listening...' : isTranscribing ? '⏳ Processing Response...' : response.trim() ? '✅ Response Captured' : '🎤 Initializing...'}
              </div>

              <div className="camera-controls-overlay">
                <button 
                  className={`control-btn ${isRecording ? 'active-record' : ''}`}
                  onClick={isRecording ? stopRecordingSession : () => mediaStream && startRecordingSession(mediaStream)}
                  title={isRecording ? 'Stop Recording' : 'Start Recording'}
                  disabled={isTranscribing}
                  style={{ opacity: isTranscribing ? 0.5 : 1 }}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="6" fill={isRecording ? 'white' : 'none'} />
                  </svg>
                </button>
              </div>
            </div>

            {/* Dynamic visualizer pulsing based on Web Audio average amplitude */}
            <div className="waveform-container" style={{ opacity: isRecording ? 1 : 0.3, display: 'flex', gap: '6px', justifyContent: 'center', alignItems: 'center', height: '60px' }}>
              <div className="waveform-bar" style={{ height: `${Math.max(8, volumeLevel * 0.4)}px` }}></div>
              <div className="waveform-bar" style={{ height: `${Math.max(8, volumeLevel * 0.6)}px` }}></div>
              <div className="waveform-bar" style={{ height: `${Math.max(8, volumeLevel * 0.8)}px` }}></div>
              <div className="waveform-bar" style={{ height: `${Math.max(8, volumeLevel * 1.0)}px` }}></div>
              <div className="waveform-bar" style={{ height: `${Math.max(8, volumeLevel * 0.7)}px` }}></div>
              <div className="waveform-bar" style={{ height: `${Math.max(8, volumeLevel * 0.5)}px` }}></div>
              <div className="waveform-bar" style={{ height: `${Math.max(8, volumeLevel * 0.3)}px` }}></div>
            </div>
          </div>

          {/* Sidebar with Questions */}
          <div className="interview-sidebar">
            <div className="glass-card question-card">
              <div className="question-card-inner">
                <div className="question-number">Question {currentQuestionIndex + 1} of {questions.length}</div>
                <h3 className="question-text">{questions[currentQuestionIndex]}</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: timer < 15 ? 'var(--danger)' : 'var(--text-secondary)', fontWeight: '700', marginTop: '12px' }}>
                  <span>Time Limit:</span>
                  <span>{timer}s remaining</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: '700', marginTop: '6px' }}>
                  <span>Recorded:</span>
                  <span style={{ color: answerDuration >= 5 ? 'var(--success)' : 'var(--danger)' }}>{answerDuration}s (min 5s)</span>
                </div>
              </div>
            </div>

            <div className="glass-card response-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="info-label">Your Transcript (Review & Edit Before Submission)</div>
              <textarea 
                className="response-box" 
                placeholder={isTranscribing ? "⏳ Processing Response..." : "Transcribing your spoken response in real-time... Or type/edit your response here before submitting."}
                value={response}
                onChange={handleResponseChange}
                disabled={isTranscribing}
              />
              
              <button 
                className="btn btn-primary"
                style={{ width: '100%', opacity: response.trim() && answerDuration >= 5 && !isTranscribing ? 1 : 0.6 }}
                onClick={handleManualSubmit}
                disabled={isTranscribing}
              >
                {isTranscribing ? 'Transcribing with Whisper AI...' : (currentQuestionIndex === questions.length - 1 ? 'Finish & Analyze' : 'Submit & Next Question')}
              </button>
            </div>
          </div>
        </div>
      )}

      {stage === 'assessment-intro' && (
        <div className="glass-card animate-fade-in" style={{ maxWidth: '640px', margin: '40px auto', padding: '40px', textAlign: 'center' }}>
          <div className="feature-icon-wrapper" style={{ margin: '0 auto 24px auto', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary)' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
          </div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '800', marginBottom: '8px' }}>Speaking Practice Finished!</h2>
          <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '16px' }}>Ready for Real Technical Assessment?</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: '1.6' }}>
            Excellent job completing the mock practice speaking interview! Next, you will take a **technical assessment** containing **5 multiple-choice questions** customized for the <strong style={{ color: 'var(--text-primary)' }}>{roleName}</strong> role.
          </p>

          <div style={{ textAlign: 'left', background: 'rgba(255, 255, 255, 0.02)', padding: '20px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '32px' }}>
            <h4 style={{ fontWeight: '700', marginBottom: '12px', color: 'var(--text-primary)' }}>Exam Rules:</h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              <li style={{ display: 'flex', gap: '8px' }}>
                <span style={{ color: 'var(--success)' }}>✓</span> 5 Questions specific to your skills ({skills.slice(0, 3).join(', ')}...).
              </li>
              <li style={{ display: 'flex', gap: '8px' }}>
                <span style={{ color: 'var(--success)' }}>✓</span> 30 seconds time limit per question.
              </li>
              <li style={{ display: 'flex', gap: '8px' }}>
                <span style={{ color: 'var(--success)' }}>✓</span> Once submitted, answers cannot be modified.
              </li>
            </ul>
          </div>

          <button 
            className="btn btn-primary" 
            onClick={() => {
              setStage('assessment-testing');
              setAssessmentTimer(30);
            }}
          >
            Start Real Assessment
          </button>
        </div>
      )}

      {stage === 'assessment-testing' && (
        <div className="glass-card animate-fade-in" style={{ maxWidth: '680px', margin: '40px auto', padding: '40px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px' }}>
            <div>
              <span className="badge badge-accent">TECHNICAL EXAM</span>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginTop: '6px' }}>Question {currentAssessmentIndex + 1} of {assessmentQuestions.length}</h3>
            </div>
            <div style={{ 
              background: assessmentTimer < 10 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(255, 255, 255, 0.03)',
              border: `1px solid ${assessmentTimer < 10 ? '#ef4444' : 'var(--border-color)'}`,
              color: assessmentTimer < 10 ? '#ef4444' : 'var(--text-primary)',
              padding: '8px 16px',
              borderRadius: 'var(--radius-md)',
              fontWeight: '700',
              fontSize: '0.9rem'
            }}>
              {assessmentTimer}s Remaining
            </div>
          </div>

          <div style={{ marginBottom: '32px' }}>
            <h4 style={{ fontSize: '1.2rem', fontWeight: '700', lineHeight: '1.5', color: 'var(--text-primary)' }}>
              {assessmentQuestions[currentAssessmentIndex]?.question}
            </h4>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '32px' }}>
            {assessmentQuestions[currentAssessmentIndex]?.options.map((option, idx) => {
              const isSelected = selectedMCQOption === idx;
              return (
                <div 
                  key={idx}
                  onClick={() => setSelectedMCQOption(idx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '16px 20px',
                    borderRadius: 'var(--radius-md)',
                    background: isSelected ? 'rgba(99, 102, 241, 0.08)' : 'rgba(255, 255, 255, 0.01)',
                    border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-color)'}`,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: isSelected ? '0 0 15px rgba(99, 102, 241, 0.1)' : 'none'
                  }}
                  className="mcq-option-hover"
                >
                  <div style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    border: `2px solid ${isSelected ? 'var(--primary)' : 'var(--text-muted)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    {isSelected && (
                      <div style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: 'var(--primary)'
                      }} />
                    )}
                  </div>
                  <span style={{ fontSize: '0.95rem', color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: isSelected ? '600' : '500' }}>
                    {option}
                  </span>
                </div>
              );
            })}
          </div>

          <button 
            className="btn btn-primary" 
            style={{ width: '100%', opacity: selectedMCQOption !== null ? 1 : 0.6 }}
            disabled={selectedMCQOption === null}
            onClick={() => handleMCQSubmit(false)}
          >
            {currentAssessmentIndex === assessmentQuestions.length - 1 ? 'Finish & View Results' : 'Submit & Next Question'}
          </button>
        </div>
      )}

      {stage === 'analyzing' && (
        <div className="glass-card animate-slide-up" style={{ maxWidth: '800px', margin: '40px auto', padding: '40px' }}>
          
          {isSavingReport ? (
            <div style={{ textAlign: 'center', padding: '60px 0' }}>
              <div className="scanner-bar-visual" style={{ width: '180px', margin: '0 auto 20px auto' }}></div>
              <h3>{loaderMessage}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '8px' }}>Evaluating technical answers and transcribing behavioral profiles...</p>
            </div>
          ) : (
            reportResult ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', borderBottom: '1px solid var(--border-color)', paddingBottom: '20px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>AI Screening Report</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Role: {roleName} | Experience: {experienceLevel}</p>
                  </div>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn btn-accent" onClick={downloadReportFile}>
                      Download Report
                    </button>
                    <button className="btn btn-secondary" onClick={() => {
                      sessionStorage.removeItem('talent_ai_interview_state');
                      setStage('setup');
                    }}>
                      Practice Again
                    </button>
                  </div>
                </div>

                <div className="scorecard-container">
                  {/* Overall score radial gauge */}
                  <div className="scorecard-radial-meta" style={{ display: 'flex', gap: '24px', alignItems: 'center', background: 'rgba(255, 255, 255, 0.01)', padding: '24px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '32px' }}>
                    <div className="scorecard-radial-circle" style={{ 
                      background: `conic-gradient(var(--success) ${(reportResult.overall_score / 100) * 360}deg, rgba(255, 255, 255, 0.05) 0deg)`,
                      flexShrink: 0
                    }}>
                      <div className="scorecard-radial-inner">
                        <span className="scorecard-radial-score">{reportResult.overall_score}</span>
                        <span className="scorecard-radial-label">Overall</span>
                      </div>
                    </div>
                    <div>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '8px' }}>
                        Screening Recommendation: <span style={{ color: reportResult.overall_score >= 75 ? 'var(--success)' : 'orange' }}>{reportResult.ai_recommendation}</span>
                      </h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5' }}>
                        Evidential scorecard generated based on your speaking practice and technical assessment answers.
                      </p>
                    </div>
                  </div>

                  {/* MCQ Assessment Highlight Card */}
                  {reportResult.mcq_score !== undefined && reportResult.mcq_score !== null && (
                    <div style={{ 
                      background: 'rgba(16, 185, 129, 0.06)', 
                      border: '1px solid var(--success)', 
                      padding: '24px', 
                      borderRadius: 'var(--radius-md)', 
                      marginBottom: '32px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <div>
                        <span style={{ fontSize: '0.8rem', color: 'var(--success)', textTransform: 'uppercase', fontWeight: '800', letterSpacing: '0.05em' }}>Real Technical Assessment</span>
                        <h3 style={{ fontSize: '1.5rem', fontWeight: '800', margin: '4px 0 0 0', color: 'var(--text-primary)' }}>
                          Exam Score: <span style={{ color: 'var(--success)' }}>{reportResult.mcq_score}%</span>
                        </h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '4px 0 0 0' }}>
                          Verified test performance for {roleName} core skills.
                        </p>
                      </div>
                      <div style={{ fontSize: '2rem', fontWeight: '900', color: 'var(--success)' }}>
                        {Math.round(reportResult.mcq_score / 20)}/5 Correct
                      </div>
                    </div>
                  )}

                  <div className="scorecard-sections-grid">
                    
                    {/* Technical Competency */}
                    <div className="scorecard-section" style={{ borderLeft: '4px solid var(--primary)' }}>
                      <div className="scorecard-section-header" style={{ color: 'var(--primary)', fontWeight: '700' }}>
                        Technical Accuracy: {reportResult.technical_score}%
                      </div>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        Matches domain concepts like testing, framework patterns, and packaging structures.
                      </p>
                    </div>

                    {/* Communication */}
                    <div className="scorecard-section" style={{ borderLeft: '4px solid var(--accent)' }}>
                      <div className="scorecard-section-header" style={{ color: 'var(--accent)', fontWeight: '700' }}>
                        Communication Clarity: {reportResult.communication_score}%
                      </div>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        Vocabulary diversity, structure correctness, and descriptive phrasing checks.
                      </p>
                    </div>

                    {/* Confidence */}
                    <div className="scorecard-section" style={{ borderLeft: '4px solid var(--success)' }}>
                      <div className="scorecard-section-header" style={{ color: 'var(--success)', fontWeight: '700' }}>
                        Speaking Confidence: {reportResult.confidence_score}%
                      </div>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        Calculated by parsing transcription filler words (um, uh, like) and response duration.
                      </p>
                    </div>

                    {/* Behavioral Summary */}
                    <div className="scorecard-section" style={{ borderLeft: '4px solid var(--warning)' }}>
                      <div className="scorecard-section-header" style={{ color: 'var(--warning)', fontWeight: '700' }}>
                        Behavioral assessment
                      </div>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                        {reportResult.behavioral_assessment}
                      </p>
                    </div>

                    {/* Q&A review */}
                    <div>
                      <h3 className="drawer-section-title" style={{ marginTop: '24px' }}>Detailed AI Response Evaluation</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginTop: '16px' }}>
                        {questions.map((q, idx) => {
                          const qEval = reportResult.questionScores && reportResult.questionScores.find(qs => qs.questionIndex === idx);
                          return (
                            <div key={idx} style={{ padding: '24px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.01)', border: '1px solid var(--border-color)' }}>
                              <p style={{ fontWeight: '800', fontSize: '0.95rem', marginBottom: '8px', color: 'var(--text-primary)' }}>Q{idx + 1}: {q}</p>
                              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', background: 'rgba(0,0,0,0.15)', padding: '16px', borderRadius: 'var(--radius-sm)', borderLeft: '4px solid var(--primary)', marginBottom: '16px', lineHeight: '1.5' }}>
                                <strong>Your Answer:</strong> {reportResult.answers[idx]}
                              </p>

                              {qEval && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px', borderTop: '1px dashed var(--border-color)', paddingTop: '16px' }}>
                                  
                                  {/* Metric Scores */}
                                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '8px' }}>
                                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '4px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Technical</div>
                                      <div style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--primary)', marginTop: '2px' }}>{qEval.technical}%</div>
                                    </div>
                                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '4px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Communication</div>
                                      <div style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--accent)', marginTop: '2px' }}>{qEval.communication}%</div>
                                    </div>
                                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '4px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Confidence</div>
                                      <div style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--success)', marginTop: '2px' }}>{qEval.confidence}%</div>
                                    </div>
                                    <div style={{ display: 'none' }}></div>
                                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '4px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Problem Solving</div>
                                      <div style={{ fontSize: '1rem', fontWeight: '800', color: 'orange', marginTop: '2px' }}>{qEval.problemSolving || qEval.technical || 80}%</div>
                                    </div>
                                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '4px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Relevance</div>
                                      <div style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--primary)', marginTop: '2px' }}>{qEval.relevance || 80}%</div>
                                    </div>
                                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '4px', textAlign: 'center', border: '1px solid var(--border-color)' }}>
                                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '700' }}>Completeness</div>
                                      <div style={{ fontSize: '1rem', fontWeight: '800', color: 'var(--accent)', marginTop: '2px' }}>{qEval.completeness || 80}%</div>
                                    </div>
                                  </div>

                                  {/* Detailed Feedback */}
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                                    <div>
                                      <strong style={{ color: 'var(--success)', display: 'block', marginBottom: '2px' }}>🟢 Strengths:</strong>
                                      <span>{qEval.strengths}</span>
                                    </div>
                                    <div>
                                      <strong style={{ color: '#ef4444', display: 'block', marginBottom: '2px' }}>🔴 Areas of Improvement:</strong>
                                      <span>{qEval.weaknesses}</span>
                                    </div>
                                    <div>
                                      <strong style={{ color: 'var(--primary)', display: 'block', marginBottom: '2px' }}>💡 Suggestions:</strong>
                                      <span>{qEval.suggestions}</span>
                                    </div>
                                  </div>

                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* MCQ Exam Review */}
                    {reportResult.mcq_questions && reportResult.mcq_answers && (
                      <div style={{ marginTop: '24px' }}>
                        <h3 className="drawer-section-title">Technical Exam Review</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' }}>
                          {reportResult.mcq_questions.map((q, idx) => {
                            const isCorrect = reportResult.mcq_answers[idx] === q.answer;
                            return (
                              <div key={idx} style={{ 
                                padding: '20px', 
                                borderRadius: 'var(--radius-md)', 
                                background: 'rgba(255, 255, 255, 0.01)', 
                                border: `1px solid ${isCorrect ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`
                              }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '8px' }}>
                                  <p style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-primary)', margin: 0 }}>Q{idx + 1}: {q.question}</p>
                                  <span style={{ 
                                    background: isCorrect ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', 
                                    color: isCorrect ? 'var(--success)' : '#ef4444',
                                    fontSize: '0.75rem',
                                    fontWeight: '700',
                                    padding: '4px 8px',
                                    borderRadius: '4px',
                                    flexShrink: 0
                                  }}>
                                    {isCorrect ? 'Correct' : 'Incorrect'}
                                  </span>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', margin: '12px 0', paddingLeft: '12px', borderLeft: '2px solid var(--border-color)' }}>
                                  {q.options.map((opt, oIdx) => {
                                    const wasSelected = reportResult.mcq_answers[idx] === oIdx;
                                    const isAnswer = q.answer === oIdx;
                                    let optColor = 'var(--text-secondary)';
                                    let optWeight = '500';
                                    if (isAnswer) {
                                      optColor = 'var(--success)';
                                      optWeight = '700';
                                    } else if (wasSelected) {
                                      optColor = '#ef4444';
                                      optWeight = '700';
                                    }
                                    return (
                                      <span key={oIdx} style={{ fontSize: '0.85rem', color: optColor, fontWeight: optWeight }}>
                                        {wasSelected ? '● ' : '○ '}{opt} {isAnswer && '(Correct Answer)'} {wasSelected && !isAnswer && '(Your Answer)'}
                                      </span>
                                    );
                                  })}
                                </div>
                                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontStyle: 'italic', marginTop: '8px', margin: 0 }}>
                                  <strong>Explanation:</strong> {q.explanation}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                  </div>
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <h3 style={{ color: 'var(--danger)' }}>Unable to generate interview report</h3>
                <p style={{ color: 'var(--text-secondary)', marginTop: '12px' }}>The analysis session failed. Please retry your practice session.</p>
                <button className="btn btn-primary" style={{ marginTop: '20px' }} onClick={() => setStage('setup')}>
                  Retry Session
                </button>
              </div>
            )
          )}
        </div>
      )}

    </div>
  );
}
