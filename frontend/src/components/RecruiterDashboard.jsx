import { useState, useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { apiCall } from '../utils/api';
import RecruiterSidebar from './RecruiterSidebar';
import AssessmentCenter from './AssessmentCenter';
import CommunicationRounds from './CommunicationRounds';
import CodingRound from './CodingRound';
import QuestionBank from './QuestionBank';
import ExamSessions from './ExamSessions';
import InvitationsCenter from './InvitationsCenter';
import AnalyticsDashboard from './AnalyticsDashboard';
import ReportsCenter from './ReportsCenter';
import SettingsCenter from './SettingsCenter';
import ProfileCenter from './ProfileCenter';
import BcgApplicants from './BcgApplicants';
import NotificationsCenter from './NotificationsCenter';
import AssessmentResultsView from './AssessmentResultsView';
import JobsManagement from './JobsManagement';
import TechnicalInterviewPanel from './TechnicalInterviewPanel';
import HRInterviewPanel from './HRInterviews';

import { 
  Users, Mail, CheckCircle2, Clock, AlertTriangle, 
  Search, Plus, TrendingUp, ChevronRight, Activity, Calendar,
  Menu, Trash2
} from 'lucide-react';

const INITIAL_DIRECTORY_CANDIDATES = [
  { id: 101, name: 'Aarav Mehta', email: 'aarav.mehta@example.com', phone: '+91 98765 43210', position: 'Senior Full Stack Engineer', experience: '8 years', aiScore: 92, status: 'TECHNICAL_INVITED', source: 'BCG Careers Portal', skills: ['React', 'Node.js', 'PostgreSQL', 'AWS'], appliedDate: '2026-06-01', history: [
    { date: '2026-06-01 09:30 AM', event: 'Imported from BCG Careers Portal' },
    { date: '2026-06-02 11:00 AM', event: 'Shortlisted for review' },
    { date: '2026-06-03 02:00 PM', event: 'Invited to Communication Round' },
    { date: '2026-06-04 04:30 PM', event: 'Completed Communication Round (Fluency: 92%, Grammar: 88%)' },
    { date: '2026-06-05 10:00 AM', event: 'Passed Communication Round & Assigned Technical Assessment' }
  ] },
  { id: 102, name: 'Ananya Iyer', email: 'ananya.iyer@example.com', phone: '+91 91234 56789', position: 'AI/ML Researcher', experience: '5 years', aiScore: 89, status: 'INTERVIEW_SCHEDULED', source: 'LinkedIn', skills: ['Python', 'PyTorch', 'TensorFlow', 'NLP'], appliedDate: '2026-06-03', history: [
    { date: '2026-06-03 10:15 AM', event: 'Imported from LinkedIn' },
    { date: '2026-06-04 01:00 PM', event: 'Shortlisted' },
    { date: '2026-06-05 03:00 PM', event: 'Completed Communication & Technical rounds successfully' },
    { date: '2026-06-08 09:00 AM', event: 'Interview scheduled with VP of Engineering' }
  ] },
  { id: 103, name: 'Rohan Sharma', email: 'rohan.sharma@example.com', phone: '+91 98123 45670', position: 'Frontend Developer', experience: '3 years', aiScore: 78, status: 'SHORTLISTED', source: 'Careers Portal', skills: ['React', 'TypeScript', 'CSS', 'Tailwind'], appliedDate: '2026-06-08', history: [
    { date: '2026-06-08 04:20 PM', event: 'Imported from Careers Portal' },
    { date: '2026-06-09 11:30 AM', event: 'Moved to Shortlisted' }
  ] },
  { id: 104, name: 'Priyanka Sen', email: 'priyanka.sen@example.com', phone: '+91 99887 76655', position: 'DevOps Architect', experience: '10 years', aiScore: 95, status: 'SELECTED', source: 'Referral', skills: ['Docker', 'Kubernetes', 'Terraform', 'CI/CD'], appliedDate: '2026-05-20', history: [
    { date: '2026-05-20 10:00 AM', event: 'Imported via internal referral' },
    { date: '2026-05-22 03:00 PM', event: 'Shortlisted & Invited to all assessments' },
    { date: '2026-05-26 04:00 PM', event: 'Completed all rounds with 95% AI score' },
    { date: '2026-06-02 02:00 PM', event: 'Final select and offer extended' }
  ] },
  { id: 105, name: 'Kabir Kapoor', email: 'kabir.kapoor@example.com', phone: '+91 97766 55443', position: 'UI/UX Designer', experience: '4 years', aiScore: 84, status: 'COMMUNICATION_INVITED', source: 'Notion Job Board', skills: ['Figma', 'Adobe XD', 'Prototyping', 'User Research'], appliedDate: '2026-06-05', history: [
    { date: '2026-06-05 11:00 AM', event: 'Imported from Notion Job Board' },
    { date: '2026-06-06 01:15 PM', event: 'Shortlisted' },
    { date: '2026-06-07 10:00 AM', event: 'Invited to Communication Round' }
  ] },
  { id: 106, name: 'Aditi Rao', email: 'aditi.rao@example.com', phone: '+91 96655 44332', position: 'Backend Go Engineer', experience: '6 years', aiScore: 87, status: 'TECHNICAL_COMPLETED', source: 'Careers Portal', skills: ['Go', 'gRPC', 'Redis', 'Docker'], appliedDate: '2026-06-06', history: [
    { date: '2026-06-06 09:00 AM', event: 'Imported from Careers Portal' },
    { date: '2026-06-07 12:00 PM', event: 'Shortlisted' },
    { date: '2026-06-08 02:00 PM', event: 'Completed Communication round (PASSED)' },
    { date: '2026-06-09 04:00 PM', event: 'Completed Technical MCQ round (Score: 87%)' }
  ] },
  { id: 107, name: 'Vikram Singh', email: 'vikram.singh@example.com', phone: '+91 95544 33221', position: 'QA Automation Lead', experience: '7 years', aiScore: 81, status: 'CODING_PASSED', source: 'LinkedIn', skills: ['Selenium', 'Cypress', 'JavaScript', 'Python'], appliedDate: '2026-05-28', history: [
    { date: '2026-05-28 02:00 PM', event: 'Imported from LinkedIn' },
    { date: '2026-05-30 11:00 AM', event: 'Shortlisted' },
    { date: '2026-06-02 03:00 PM', event: 'Completed Communication & Technical assessments' },
    { date: '2026-06-05 06:00 PM', event: 'Completed Coding Round (Passed 5/5 test cases)' }
  ] },
  { id: 108, name: 'Meera Nair', email: 'meera.nair@example.com', phone: '+91 94433 22110', position: 'Product Manager', experience: '9 years', aiScore: 90, status: 'REJECTED', source: 'Referral', skills: ['Agile', 'Product Strategy', 'Roadmapping', 'Jira'], appliedDate: '2026-05-25', history: [
    { date: '2026-05-25 10:00 AM', event: 'Imported from Referral' },
    { date: '2026-05-28 01:00 PM', event: 'Shortlisted' },
    { date: '2026-06-01 03:00 PM', event: 'Completed assessments with low technical score' },
    { date: '2026-06-03 04:00 PM', event: 'Rejected after recruiter review' }
  ] }
];

export default function RecruiterDashboard({ jobs, onAddJob, onDeleteJob, addToast, fetchJobs, userData }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [directoryCandidates, setDirectoryCandidates] = useState([]);
  const [directoryLoading, setDirectoryLoading] = useState(true);

  // Company branding for dashboard header
  const [dashCompany, setDashCompany] = useState(null);
  const [dashLogoError, setDashLogoError] = useState(false);

  useEffect(() => {
    const fetchCompany = async () => {
      try {
        const data = await apiCall('/api/company/me');
        if (data) setDashCompany(data);
      } catch (e) {
        console.error('Error fetching company in dashboard:', e);
      }
    };
    fetchCompany();
  }, []);

  // Sync profile photo for header avatar dynamically
  const [avatar, setAvatar] = useState('');
  const userEmailKey = userData?.email ? userData.email.toLowerCase().trim() : '';

  useEffect(() => {
    if (userEmailKey) {
      setAvatar(localStorage.getItem(`profileAvatar_${userEmailKey}`) || localStorage.getItem('profileAvatar') || '');
    }
  }, [userEmailKey, location.pathname]);

  // Split states for Shortlisted (>= 60) vs Not Shortlisted (< 60)
  const [shortlistedCandidates, setShortlistedCandidates] = useState([]);
  const [notShortlistedCandidates, setNotShortlistedCandidates] = useState([]);
  const [candidateDirectoryTab, setCandidateDirectoryTab] = useState('shortlisted');

  // Automatically split directoryCandidates when it changes
  useEffect(() => {
    const shortlisted = directoryCandidates.filter(c => (c.aiScore || c.matchScore || 0) >= 60);
    const notShortlisted = directoryCandidates.filter(c => (c.aiScore || c.matchScore || 0) < 60);
    setShortlistedCandidates(shortlisted);
    setNotShortlistedCandidates(notShortlisted);
  }, [directoryCandidates]);

  // Fetch candidates from backend — called on mount and can be triggered to refresh
  const loadCandidates = async () => {
    setDirectoryLoading(true);
    try {
      const res = await fetch('/api/candidates/directory', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        // Backend returns either an array of candidates or an object { shortlisted, notShortlisted }
        const rawArray = Array.isArray(data) ? data : [...(data.shortlisted || []), ...(data.notShortlisted || [])];
        const safeData = rawArray.map(c => {
          const originalItem = c.source && typeof c.source === 'object' && !c.source.appliedAt ? c.source : {};
          // Determine status: portal applicants start as 'Applied', others use their stored status
          const rawStatus = c.status || originalItem.status || c.source?.status || '';
          const displayStatus = rawStatus && rawStatus !== '' ? rawStatus : (
            (c.source?.source === 'portal') ? 'Applied' : 'SHORTLISTED'
          );
          return {
            ...c,
            name: c.name || originalItem.name || 'Unnamed Candidate',
            email: c.email || originalItem.email || '',
            phone: c.phone || originalItem.phone || c.source?.phone || '',
            position: c.role || originalItem.position || c.source?.jobTitle || 'Candidate',
            experience: c.experience || originalItem.experience || 'Entry-level',
            aiScore: c.aiScore || c.matchScore || originalItem.aiScore || c.source?.matchScore || 0,
            status: displayStatus,
            source: (c.source && typeof c.source === 'object' && c.source.source) || originalItem.source || 'Careers Portal',
            skills: c.skills || originalItem.skills || [],
            appliedDate: c.appliedDate || originalItem.appliedDate || (c.createdAt ? new Date(c.createdAt).toLocaleDateString() : new Date().toLocaleDateString()),
            history: c.history || originalItem.history || [
              { date: c.createdAt ? new Date(c.createdAt).toLocaleString() : new Date().toLocaleString(), event: 'Application submitted via Careers Portal' }
            ]
          };
        });
        setDirectoryCandidates(safeData);
      } else {
        // First time (404) or error: seed the server with initial data
        await fetch('/api/candidates/directory', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(INITIAL_DIRECTORY_CANDIDATES)
        });
        setDirectoryCandidates(INITIAL_DIRECTORY_CANDIDATES);
      }
    } catch (err) {
      console.error('Failed to load directory candidates:', err);
      setDirectoryCandidates(INITIAL_DIRECTORY_CANDIDATES);
    } finally {
      setDirectoryLoading(false);
    }
  };

  useEffect(() => {
    loadCandidates();
  }, []);


  const persistCandidateEdits = async (candidates) => {
    try {
      await fetch('/api/candidates/directory', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(candidates)
      });
    } catch (e) {
      console.error('Failed to persist candidate edits:', e);
    }
  };
  const [bcgCandidates, setBcgCandidates] = useState([]);
  const [bcgLoading, setBcgLoading] = useState(false);
  const [bcgError, setBcgError] = useState(null);

  // Mobile sidebar drawer open state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Manage jobs modal open state
  const [isManageJobsOpen, setIsManageJobsOpen] = useState(false);

  // Notifications drawer state
  const [showNotifications, setShowNotifications] = useState(false);

  // Candidate Details Drawer
  const [selectedCandidate, setSelectedCandidate] = useState(null);

  // Invitation modal state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteTargetCandidate, setInviteTargetCandidate] = useState(null);
  const [inviteType, setInviteType] = useState('communication');
  const [selectedInviteAssessment, setSelectedInviteAssessment] = useState('');
  const [selectedInviteJobId, setSelectedInviteJobId] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [assessments, setAssessments] = useState([]);
  const [sentInviteCredentials, setSentInviteCredentials] = useState(null);

  // Profile editing state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    phone: '',
    position: '',
    experience: '',
    source: ''
  });

  // Reset editing mode when candidate changes
  useEffect(() => {
    if (!selectedCandidate) {
      setIsEditingProfile(false);
    }
  }, [selectedCandidate]);

  // Auto-close mobile sidebar drawer on navigation
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  // Job Form modal fields
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [jobForm, setJobForm] = useState({
    title: '',
    companyName: 'TalentAI Inc.',
    department: 'Engineering',
    location: 'Remote',
    salary: 'Negotiable',
    type: 'Full-time',
    experience: 'Senior-level',
    description: '',
    skills: '',
    responsibilities: ''
  });
  const [isSubmittingJob, setIsSubmittingJob] = useState(false);
  const [jobErrors, setJobErrors] = useState({});

  // Search & Filter for Candidates page
  const [candSearch, setCandSearch] = useState('');
  const [candFilterStatus, setCandFilterStatus] = useState('All');
  const [candFilterSource, setCandFilterSource] = useState('All');

  // Load BCG candidates if needed
  const fetchBcgCandidates = async () => {
    setBcgLoading(true);
    setBcgError(null);
    try {
      const data = await apiCall('/api/candidates/bcg');
      setBcgCandidates(data);
    } catch (err) {
      setBcgError(err.message);
    } finally {
      setBcgLoading(false);
    }
  };

  useEffect(() => {
    if (location.pathname.includes('bcg-applicants')) {
      fetchBcgCandidates();
    }
  }, [location.pathname]);

  useEffect(() => {
    async function loadAssessments() {
      try {
        const data = await apiCall('/api/assessments');
        setAssessments(data);
      } catch (err) {
        console.error('Failed to fetch assessments:', err);
      }
    }
    loadAssessments();
  }, []);

  const getInviteTypeFromStatus = (candidate) => {
    if (!candidate || !candidate.status) return 'communication';
    const status = candidate.status.toUpperCase();
    if (status.includes('TECHNICAL') || status.includes('CODING')) return 'technical';
    if (status.includes('COMMUNICATION')) return 'communication';
    return 'communication';
  };

  const openInviteModal = (candidate) => {
    setInviteTargetCandidate(candidate);
    setInviteType('technical');
    setSelectedInviteAssessment(candidate?.assigned_assessment_id ? String(candidate.assigned_assessment_id) : '');
    setSelectedInviteJobId(jobs.length > 0 ? jobs[0].id : '');
    setShowInviteModal(true);
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteTargetCandidate) {
      addToast('Please choose a candidate to invite.', 'error');
      return;
    }

    if (inviteType === 'technical' && !selectedInviteAssessment) {
      addToast('Please select a technical assessment to assign.', 'error');
      return;
    }

    setInviteLoading(true);
    try {
      const payload = {
        inviteType,
        candidateId: inviteTargetCandidate.id,
        candidateEmail: inviteTargetCandidate.email,
        candidateName: inviteTargetCandidate.name,
        assessmentId: inviteType === 'technical' ? selectedInviteAssessment : null,
        jobId: inviteType === 'communication' ? selectedInviteJobId : null,
        jobTitle: inviteType === 'communication'
          ? (jobs.find(j => j.id === selectedInviteJobId || j.id === Number(selectedInviteJobId))?.title || inviteTargetCandidate.position || 'Communication Round')
          : null
      };

      const result = await apiCall('/api/invitations/send', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      const historyEvent = `Assigned unified assessment: ${assessments.find(a => a.id === selectedInviteAssessment)?.title || 'Unified Assessment'}`;

      const updatedCands = directoryCandidates.map(c => {
        if (c.id === inviteTargetCandidate.id) {
          return {
            ...c,
            status: 'TECHNICAL_INVITED',
            history: [
              { date: new Date().toLocaleString(), event: historyEvent },
              ...(c.history || [])
            ]
          };
        }
        return c;
      });

      setDirectoryCandidates(updatedCands);
      persistCandidateEdits(updatedCands);
      setShowInviteModal(false);
      // Show credentials modal so recruiter can see temp password
      setSentInviteCredentials({
        candidateEmail: inviteTargetCandidate.email,
        candidateName: inviteTargetCandidate.name,
        tempPassword: result.tempPassword,
        previewUrl: result.emailResult?.previewUrl || null,
        inviteType
      });
      setInviteTargetCandidate(null);
      setSelectedInviteAssessment('');
      setInviteLoading(false);
    } catch (err) {
      console.error('Failed to send invitation:', err);
      addToast(err.message || 'Failed to send invitation.', 'error');
      setInviteLoading(false);
    }
  };

  const handleCreateJobSubmit = async (e) => {
    e.preventDefault();
    setJobErrors({});
    const validationErrors = {};

    if (!jobForm.title.trim()) validationErrors.title = 'Job Title is required';
    if (!jobForm.companyName.trim()) validationErrors.companyName = 'Company Name is required';
    if (!jobForm.location.trim()) validationErrors.location = 'Location is required';
    if (!jobForm.skills.trim()) validationErrors.skills = 'Required Skills are required';
    if (!jobForm.description.trim()) validationErrors.description = 'Job Description is required';

    if (Object.keys(validationErrors).length > 0) {
      setJobErrors(validationErrors);
      addToast('Please correct form errors.', 'error');
      return;
    }

    setIsSubmittingJob(true);
    try {
      const result = await apiCall('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: jobForm.title,
          company: jobForm.companyName,
          location: jobForm.location,
          type: jobForm.type,
          experience: jobForm.experience,
          skills: jobForm.skills,
          description: jobForm.description,
          salary: jobForm.salary,
          responsibilities: jobForm.responsibilities,
          department: jobForm.department
        })
      });

      onAddJob(result.job);
      if (fetchJobs) fetchJobs();
      setIsJobModalOpen(false);
      setJobForm({
        title: '',
        companyName: 'TalentAI Inc.',
        department: 'Engineering',
        location: 'Remote',
        salary: 'Negotiable',
        type: 'Full-time',
        experience: 'Senior-level',
        description: '',
        skills: '',
        responsibilities: ''
      });
      addToast('Job posted successfully!', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to create job', 'error');
    } finally {
      setIsSubmittingJob(false);
    }
  };

  // Get current subpath for title
  const getPageTitle = () => {
    const path = location.pathname.replace('/dashboard', '').replace('/', '');
    if (!path) return 'Recruiter Overview';
    if (path === 'communication') return 'Communication Round';
    if (path === 'technical') return 'Technical Assessment';
    if (path === 'coding') return 'Coding Round';
    if (path === 'technical-interview') return 'Technical Interview';
    if (path === 'hr-interview') return 'HR Interview';
    return path.replace('-', ' ');
  };
  const viewTitle = getPageTitle();

  // Dashboard KPI Stats calculation
  const totalCands = directoryCandidates.length;
  const shortlistedCount = directoryCandidates.filter(c => (c.aiScore || c.matchScore || 0) >= 60).length;
  const notShortlistedCount = directoryCandidates.filter(c => (c.aiScore || c.matchScore || 0) < 60).length;
  const commInvites = directoryCandidates.filter(c => ['COMMUNICATION_INVITED', 'COMMUNICATION_COMPLETED', 'COMMUNICATION_PASSED'].includes(c.status)).length;
  const techInvites = directoryCandidates.filter(c => ['TECHNICAL_INVITED', 'TECHNICAL_COMPLETED', 'TECHNICAL_PASSED'].includes(c.status)).length;
  const codingInvites = directoryCandidates.filter(c => ['CODING_INVITED', 'CODING_COMPLETED', 'CODING_PASSED'].includes(c.status)).length;
  const techInterviewCount = directoryCandidates.filter(c => ['TECH_INTERVIEW_SCHEDULED', 'TECH_INTERVIEW_COMPLETED', 'TECH_INTERVIEW_PASSED'].includes(c.status)).length;
  const hrInterviewCount = directoryCandidates.filter(c => ['HR_INTERVIEW_SCHEDULED', 'HR_INTERVIEW_COMPLETED'].includes(c.status)).length;
  const completedAssessments = directoryCandidates.filter(c => c.status.includes('COMPLETED') || c.status.includes('PASSED')).length;
  const passRate = totalCands > 0 ? Math.round((directoryCandidates.filter(c => c.status.includes('PASSED') || c.status === 'SELECTED').length / totalCands) * 100) : 78;

  // View: Dashboard Home View
  const renderDashboardHome = () => {
    const recentActivity = [
      { id: 1, type: 'invite', text: 'Communication round invite sent to Aarav Mehta', time: '1 hour ago', initials: 'AM', color: '#3b82f6' },
      { id: 2, type: 'complete', text: 'Ananya Iyer completed AI Speaking Evaluation (Fluency: 89%)', time: '3 hours ago', initials: 'AI', color: '#10b981' },
      { id: 3, type: 'new', text: 'New candidate Rohan Sharma imported from BCG Careers Portal', time: '5 hours ago', initials: 'RS', color: '#8b5cf6' },
      { id: 4, type: 'complete', text: 'Aditi Rao completed Technical Assessment (87% correctness)', time: 'Yesterday', initials: 'AR', color: '#10b981' }
    ];

    // CSS Chart Values
    const funnelSteps = [
      { label: 'Shortlisted', value: directoryLoading ? '...' : shortlistedCount, pct: directoryLoading ? 0 : 100, color: 'linear-gradient(90deg, #10b981 0%, #059669 100%)' },
      { label: 'Comm Round', value: directoryLoading ? '...' : commInvites, pct: directoryLoading ? 0 : (Math.round((commInvites/totalCands)*100) || 75), color: 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)' },
      { label: 'Tech Round', value: directoryLoading ? '...' : techInvites, pct: directoryLoading ? 0 : (Math.round((techInvites/totalCands)*100) || 55), color: 'linear-gradient(90deg, #8b5cf6 0%, #7c3aed 100%)' },
      { label: 'Coding Round', value: directoryLoading ? '...' : codingInvites, pct: directoryLoading ? 0 : (Math.round((codingInvites/totalCands)*100) || 35), color: 'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)' },
      { label: 'Tech Interview', value: directoryLoading ? '...' : techInterviewCount, pct: directoryLoading ? 0 : (Math.round((techInterviewCount/totalCands)*100) || 25), color: 'linear-gradient(90deg, #6366f1 0%, #4f46e5 100%)' },
      { label: 'HR Interview', value: directoryLoading ? '...' : hrInterviewCount, pct: directoryLoading ? 0 : (Math.round((hrInterviewCount/totalCands)*100) || 18), color: 'linear-gradient(90deg, #ec4899 0%, #db2777 100%)' },
      { label: 'Offers released', value: directoryLoading ? '...' : (directoryCandidates.filter(c => c.status === 'SELECTED').length), pct: directoryLoading ? 0 : (Math.round(((directoryCandidates.filter(c => c.status === 'SELECTED').length)/totalCands)*100) || 15), color: 'linear-gradient(90deg, #14b8a6 0%, #0d9488 100%)' }
    ];

    const handleCardClick = (label) => {
      if (label === 'Shortlisted Candidates') {
        setCandidateDirectoryTab('shortlisted');
        navigate('/dashboard/candidates');
      } else if (label === 'Not Shortlisted') {
        setCandidateDirectoryTab('notShortlisted');
        navigate('/dashboard/candidates');
      } else if (label === 'Comm Invites') {
        navigate('/dashboard/communication');
      } else if (label === 'Technical Invites') {
        navigate('/dashboard/technical');
      } else if (label === 'Coding Invites') {
        navigate('/dashboard/coding');
      } else if (label === 'Assessments Completed') {
        navigate('/dashboard/results');
      } else if (label === 'Pass Rate') {
        navigate('/dashboard/analytics');
      }
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        {/* welcome info with company logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          {dashCompany && dashCompany.logo && !dashLogoError ? (
            <img
              src={dashCompany.logo}
              alt={dashCompany.name}
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                objectFit: 'cover',
                flexShrink: 0,
                boxShadow: '0 4px 20px rgba(56,189,248,0.2)',
                border: '2px solid rgba(56,189,248,0.15)'
              }}
              onError={() => setDashLogoError(true)}
            />
          ) : (
            <div style={{
              width: '52px', height: '52px', borderRadius: '14px',
              background: 'linear-gradient(135deg, #38bdf8 0%, #6366f1 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontWeight: '900', fontSize: '1.3rem',
              boxShadow: '0 4px 20px rgba(56,189,248,0.25)',
              flexShrink: 0
            }}>
              {dashCompany?.name ? dashCompany.name.charAt(0) : 'V'}
            </div>
          )}
          <div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: '800', margin: '0 0 6px 0', color: 'var(--text-primary)' }}>
              {dashCompany?.name ? `${dashCompany.name}` : 'Recruiter Console'}
            </h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Overview of candidate evaluations, proctoring details, and funnel conversions.</p>
          </div>
        </div>

        {/* 6 KPI Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '20px' }}>
          {[
            { label: 'Shortlisted Candidates', value: directoryLoading ? '...' : shortlistedCount, desc: 'Score >= 60%', icon: Users, color: '#10b981' },
            { label: 'Not Shortlisted', value: directoryLoading ? '...' : notShortlistedCount, desc: 'Score < 60%', icon: AlertTriangle, color: '#ef4444' },
            { label: 'Comm Invites', value: directoryLoading ? '...' : commInvites, desc: 'AI speaking rounds', icon: Mail, color: '#3b82f6' },
            { label: 'Technical Invites', value: directoryLoading ? '...' : techInvites, desc: 'Skill assessments', icon: Clock, color: '#8b5cf6' },
            { label: 'Coding Invites', value: directoryLoading ? '...' : codingInvites, desc: 'Algorithm challenges', icon: Activity, color: '#f59e0b' },
            { label: 'Assessments Completed', value: directoryLoading ? '...' : completedAssessments, desc: 'Rounds finished', icon: CheckCircle2, color: '#10b981' },
            { label: 'Pass Rate', value: directoryLoading ? '...' : `${passRate}%`, desc: 'Average conversion', icon: TrendingUp, color: '#ec4899' }
          ].map((card, i) => {
            const Icon = card.icon;
            return (
              <div 
                key={i} 
                className="glass-card" 
                onClick={() => handleCardClick(card.label)}
                style={{ 
                  padding: '20px', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  userSelect: 'none',
                  border: '1px solid var(--border-color)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 10px 25px rgba(0, 0, 0, 0.2)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>{card.label}</span>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', color: card.color }}>
                    <Icon size={16} />
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '1.75rem', fontWeight: '900', color: 'var(--text-primary)', marginBottom: '4px' }}>{card.value}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{card.desc}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
          {/* Funnel & trends */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '800', margin: '0 0 20px 0', color: 'var(--text-primary)' }}>Recruitment Funnel & Drop-off</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {funnelSteps.map((step, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <span style={{ width: '110px', fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>{step.label}</span>
                  <div style={{ flex: 1, height: '24px', background: 'rgba(255,255,255,0.03)', borderRadius: '6px', overflow: 'hidden', position: 'relative' }}>
                    <div style={{ width: `${step.pct}%`, height: '100%', background: step.color, borderRadius: '6px', display: 'flex', alignItems: 'center', paddingLeft: '10px', transition: 'width 1s ease' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: '800', color: 'white' }}>{directoryLoading ? '...' : `${step.value} (${step.pct}%)`}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Assessment trends & completion rate */}
          <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyBetween: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', margin: '0 0 20px 0', color: 'var(--text-primary)' }}>Assessment Completion Trends</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '20px' }}>
                {[
                  { name: 'Technical MCQ', rate: '92%', count: '38 completed', color: '#8b5cf6' },
                  { name: 'Coding Rounds', rate: '81%', count: '22 completed', color: '#f59e0b' },
                  { name: 'AI Speaking', rate: '96%', count: '45 completed', color: '#3b82f6' }
                ].map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', borderRadius: '8px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)' }}>
                    <div>
                      <div style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--text-primary)' }}>{item.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{item.count}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.1rem', fontWeight: '800', color: item.color }}>{item.rate}</div>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: '700' }}>COMPLETION</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Stage Performance & Monthly Analytics */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '24px' }}>
          {/* Stage performance */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '800', margin: '0 0 20px 0', color: 'var(--text-primary)' }}>Stage Wise Average Scores</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {[
                { label: 'Technical Assessment', avg: 82, color: '#8b5cf6' },
                { label: 'Communication (Fluency)', avg: 78, color: '#3b82f6' },
                { label: 'Coding Challenge', avg: 68, color: '#f59e0b' }
              ].map((perf, i) => (
                <div key={i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: '600', marginBottom: '6px' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{perf.label}</span>
                    <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{perf.avg}% Avg</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.03)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${perf.avg}%`, height: '100%', backgroundColor: perf.color, borderRadius: '4px' }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly volume comparison */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: '800', margin: '0 0 20px 0', color: 'var(--text-primary)' }}>Monthly Recruitment Analytics</h3>
            <div style={{ display: 'flex', height: '150px', alignItems: 'flex-end', justifyContent: 'space-around', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)' }}>
              {[
                { month: 'Mar', applied: 40, hired: 5 },
                { month: 'Apr', applied: 65, hired: 8 },
                { month: 'May', applied: 90, hired: 12 },
                { month: 'Jun', applied: 110, hired: 15 }
              ].map((data, idx) => (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-end', height: '120px' }}>
                    {/* Applied bar */}
                    <div style={{ width: '14px', height: `${(data.applied/120)*100}px`, background: 'rgba(59, 130, 246, 0.7)', borderRadius: '3px', position: 'relative' }} title={`Applied: ${data.applied}`}></div>
                    {/* Hired bar */}
                    <div style={{ width: '14px', height: `${(data.hired/120)*100}px`, background: 'rgba(16, 185, 129, 0.9)', borderRadius: '3px', position: 'relative' }} title={`Hired: ${data.hired}`}></div>
                  </div>
                  <span style={{ fontSize: '0.78rem', fontWeight: '600', color: 'var(--text-secondary)' }}>{data.month}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '12px', fontSize: '0.78rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '10px', height: '10px', background: 'rgba(59, 130, 246, 0.7)', borderRadius: '2px' }}></span>
                <span style={{ color: 'var(--text-secondary)' }}>Active Applicants</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: '10px', height: '10px', background: 'rgba(16, 185, 129, 0.9)', borderRadius: '2px' }}></span>
                <span style={{ color: 'var(--text-secondary)' }}>Offers Extended</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity Section */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: '800', margin: '0 0 16px 0', color: 'var(--text-primary)' }}>Recent Activity log</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {recentActivity.map((act) => (
              <div key={act.id} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '12px 16px', borderRadius: '8px', background: 'rgba(255,255,255,0.01)', border: '1px solid var(--border-color)' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.05)', color: act.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.85rem' }}>
                  {act.initials}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: '0 0 4px 0', fontSize: '0.88rem', fontWeight: '600', color: 'var(--text-primary)' }}>{act.text}</p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{act.time}</span>
                </div>
                <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // View: Candidates Directory Module
  const renderCandidatesView = () => {
    const baseFiltered = directoryCandidates.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(candSearch.toLowerCase()) || 
                            c.position.toLowerCase().includes(candSearch.toLowerCase()) ||
                            c.skills.some(s => s.toLowerCase().includes(candSearch.toLowerCase()));
      const matchesStatus = candFilterStatus === 'All' || c.status === candFilterStatus;
      const matchesSource = candFilterSource === 'All' || c.source === candFilterSource;
      return matchesSearch && matchesStatus && matchesSource;
    });

    const shortlistedFiltered = baseFiltered.filter(c => (c.aiScore || c.matchScore || 0) >= 60);
    const notShortlistedFiltered = baseFiltered.filter(c => (c.aiScore || c.matchScore || 0) < 60);

    const filtered = candidateDirectoryTab === 'shortlisted' ? shortlistedFiltered : notShortlistedFiltered;

    const sources = Array.from(new Set(directoryCandidates.map(c => c.source)));

    return (
      <div className="candidate-directory" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800', margin: '0 0 6px 0', color: 'var(--text-primary)' }}>Candidate Directory</h2>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>All applicants from the careers portal. Review, shortlist, and manage hiring rounds.</p>
          </div>
          <button
            onClick={loadCandidates}
            disabled={directoryLoading}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 18px', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', opacity: directoryLoading ? 0.65 : 1, flexShrink: 0, transition: 'all 0.2s' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
            {directoryLoading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>

        {/* Filter Toolbar */}
        <div className="glass-card" style={{ display: 'flex', gap: '16px', padding: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px', position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search candidate name, position, skills..." 
              value={candSearch}
              onChange={(e) => setCandSearch(e.target.value)}
              style={{ width: '100%', padding: '10px 12px 10px 40px', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', background: '#FFFFFF', color: 'var(--text-primary)', fontSize: '0.88rem' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <select 
              value={candFilterStatus}
              onChange={(e) => setCandFilterStatus(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: '#FFFFFF', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '0.85rem' }}
            >
              <option value="All">All Statuses</option>
              <option value="Applied">Applied</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="COMMUNICATION_INVITED">Communication Invited</option>
              <option value="COMMUNICATION_COMPLETED">Communication Completed</option>
              <option value="COMMUNICATION_PASSED">Communication Passed</option>
              <option value="TECHNICAL_INVITED">Technical Invited</option>
              <option value="TECHNICAL_COMPLETED">Technical Completed</option>
              <option value="TECHNICAL_PASSED">Technical Passed</option>
              <option value="CODING_INVITED">Coding Invited</option>
              <option value="CODING_COMPLETED">Coding Completed</option>
              <option value="CODING_PASSED">Coding Passed</option>
              <option value="TECH_INTERVIEW_SCHEDULED">Tech Interview Scheduled</option>
              <option value="TECH_INTERVIEW_PASSED">Tech Interview Passed</option>
              <option value="HR_INTERVIEW_SCHEDULED">HR Interview Scheduled</option>
              <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
              <option value="SELECTED">Selected</option>
              <option value="REJECTED">Rejected</option>
            </select>

            <select 
              value={candFilterSource}
              onChange={(e) => setCandFilterSource(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: '#FFFFFF', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '0.85rem' }}
            >
              <option value="All">All Sources</option>
              {sources.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Dynamic Glassmorphic Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', gap: '24px', marginBottom: '8px', padding: '0 4px' }}>
          <button
            onClick={() => setCandidateDirectoryTab('shortlisted')}
            style={{
              padding: '12px 8px',
              background: 'transparent',
              border: 'none',
              borderBottom: candidateDirectoryTab === 'shortlisted' ? '2px solid var(--primary, #38bdf8)' : '2px solid transparent',
              color: candidateDirectoryTab === 'shortlisted' ? 'var(--text-primary)' : 'var(--text-muted, #94a3b8)',
              fontWeight: '700',
              fontSize: '0.95rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            <span>Shortlisted Candidates</span>
            <span style={{
              background: 'rgba(56, 189, 248, 0.15)',
              color: '#38bdf8',
              padding: '2px 8px',
              borderRadius: '12px',
              fontSize: '0.75rem',
              fontWeight: '800'
            }}>
              {shortlistedFiltered.length}
            </span>
          </button>
          <button
            onClick={() => setCandidateDirectoryTab('notShortlisted')}
            style={{
              padding: '12px 8px',
              background: 'transparent',
              border: 'none',
              borderBottom: candidateDirectoryTab === 'notShortlisted' ? '2px solid var(--primary, #38bdf8)' : '2px solid transparent',
              color: candidateDirectoryTab === 'notShortlisted' ? 'var(--text-primary)' : 'var(--text-muted, #94a3b8)',
              fontWeight: '700',
              fontSize: '0.95rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            <span>Not Shortlisted Candidates</span>
            <span style={{
              background: 'rgba(239, 68, 68, 0.15)',
              color: '#ef4444',
              padding: '2px 8px',
              borderRadius: '12px',
              fontSize: '0.75rem',
              fontWeight: '800'
            }}>
              {notShortlistedFiltered.length}
            </span>
          </button>
        </div>

        {/* Candidate List Table */}
        <div className="candidate-table-wrapper" style={{ overflowX: 'auto' }}>
          <table className="candidate-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid var(--border-color)' }}>
                <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Candidate Info</th>
                <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Position</th>
                <th style={{ padding: '16px 20px', textAlign: 'left', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Source</th>
                <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Match Score</th>
                <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Invitation</th>
                <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Status</th>
                <th style={{ padding: '16px 20px', textAlign: 'center', fontSize: '0.78rem', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {directoryLoading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                      <div className="spinner" style={{ width: '28px', height: '28px', border: '3px solid var(--border-color)', borderTopColor: 'var(--primary, #38bdf8)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading candidates...</span>
                      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>No candidates match the selected filters.</td>
                </tr>
              ) : (
                filtered.map(cand => (
                  <tr key={cand.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '16px 20px' }}>
                      <div>
                        <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.95rem' }}>{cand.name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          <a href={`mailto:${cand.email}`} style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>{cand.email}</a> &bull; {cand.phone}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-primary)', fontWeight: '600' }}>{cand.position}</td>
                    <td style={{ padding: '16px 20px', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{cand.source}</td>
                    <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                      <span style={{ fontWeight: '800', color: cand.aiScore >= 85 ? '#38bdf8' : '#f59e0b', fontSize: '1rem' }}>{cand.aiScore}%</span>
                    </td>
                    <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.85rem', fontWeight: '700', color: cand.status.includes('INVITED') ? '#2563eb' : '#475569' }}>
                          {cand.status.includes('INVITED') ? 'Invited' : 'Not Sent'}
                        </span>
                        <button
                          className="btn btn-outline"
                          style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                          onClick={() => openInviteModal(cand)}
                        >
                          {cand.status.includes('INVITED') ? 'Resend' : 'Send Invite'}
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                      <span className={`candidate-badge ${
                        ['SELECTED', 'CODING_PASSED', 'TECHNICAL_PASSED', 'COMMUNICATION_PASSED'].includes(cand.status) ? 'blue' : 
                        cand.status === 'REJECTED' ? 'red' : 
                        cand.status.includes('COMPLETED') ? 'blue' : 'yellow'
                      }`} style={{ fontSize: '0.7rem', textTransform: 'none', padding: '4px 10px' }}>
                        {cand.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td style={{ padding: '16px 20px', textAlign: 'center' }}>
                      <button 
                        className="btn btn-secondary" 
                        onClick={() => setSelectedCandidate(cand)}
                        style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                      >
                        Details &amp; History
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // Header render
  const renderHeader = () => {
    return (
      <header className="recruiter-top-header" style={{
        height: '70px',
        borderBottom: '1px solid var(--border-color)',
        backgroundColor: 'var(--bg-panel)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 32px',
        flexShrink: 0,
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.02)'
      }}>
        {/* Left side: Page Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="icon-btn sidebar-hamburger-btn"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '4px',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            aria-label="Open Sidebar"
          >
            <Menu size={20} />
          </button>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '800', margin: 0, textTransform: 'capitalize', color: 'var(--text-primary)' }}>
            {viewTitle}
          </h2>
        </div>

        {/* Right side: Actions, Notifications & Avatar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>


          {/* User profile avatar summary */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ textAlign: 'right', display: 'none', md: 'block' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-primary)' }}>{userData?.name || 'Sarah Wilson'}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{userData?.email || 'sarah@hireai.com'}</div>
            </div>
            
            <Link to="/dashboard/profile" style={{ textDecoration: 'none' }}>
              {avatar ? (
                <img 
                  src={avatar} 
                  alt={userData?.name || 'Recruiter'} 
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '2px solid var(--border-color)'
                  }} 
                />
              ) : (
                <div style={{ 
                  width: '36px', 
                  height: '36px', 
                  borderRadius: '50%', 
                  backgroundColor: 'rgba(56, 189, 248, 0.15)', 
                  color: '#38bdf8', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  fontWeight: '700',
                  fontSize: '0.9rem',
                  border: '2px solid var(--border-color)'
                }}>
                  {userData?.name ? userData.name.split(' ').map(n => n[0]).join('') : 'SW'}
                </div>
              )}
            </Link>
          </div>
        </div>
      </header>
    );
  };

  return (
    <div className="recruiter-dashboard-layout" style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', backgroundColor: 'var(--bg-dark)' }}>
      {/* Sidebar Backdrop for Mobile Drawer */}
      <div 
        className={`recruiter-sidebar-backdrop ${isSidebarOpen ? 'show' : ''}`} 
        onClick={() => setIsSidebarOpen(false)}
      />

      {/* Sidebar Menu Fixed */}
      <RecruiterSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Right Content View Wrapper */}
      <div className="recruiter-main-area" style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        
        {/* Fixed Top Header */}
        {renderHeader()}

        {/* Dynamic Nested Routes Content Area */}
        <div className="recruiter-content-area" style={{ flexGrow: 1, overflowY: location.pathname.includes('/jobs') ? 'hidden' : 'auto', padding: location.pathname.includes('/jobs') ? '0' : '32px', display: 'flex', flexDirection: 'column' }}>
          <Routes>
            <Route index element={renderDashboardHome()} />
            <Route path="candidates" element={renderCandidatesView()} />
            <Route path="results" element={<AssessmentResultsView addToast={addToast} />} />
            <Route path="communication" element={<ExamSessions type="communication" addToast={addToast} />} />
            <Route path="technical" element={<ExamSessions type="technical" addToast={addToast} />} />
            <Route path="coding" element={<ExamSessions type="coding" addToast={addToast} />} />
            <Route path="jobs/*" element={<JobsManagement addToast={addToast} />} />
            <Route path="invitations" element={<InvitationsCenter jobs={jobs} candidates={directoryCandidates} setCandidates={setDirectoryCandidates} addToast={addToast} />} />
            <Route path="analytics" element={<AnalyticsDashboard />} />
            <Route path="reports" element={<ReportsCenter addToast={addToast} />} />
            <Route path="settings" element={<SettingsCenter addToast={addToast} />} />
            <Route path="profile" element={<ProfileCenter addToast={addToast} />} />
            <Route path="bcg-applicants" element={<BcgApplicants candidates={bcgCandidates} loading={bcgLoading} error={bcgError} onRefresh={fetchBcgCandidates} />} />
            <Route path="technical-interview" element={<TechnicalInterviewPanel candidates={directoryCandidates} setCandidates={setDirectoryCandidates} addToast={addToast} />} />
            <Route path="hr-interview" element={<HRInterviewPanel candidates={directoryCandidates} setCandidates={setDirectoryCandidates} addToast={addToast} />} />
          </Routes>
        </div>

      </div>

      {/* INVITATION SENT — CREDENTIALS MODAL */}
      {sentInviteCredentials && (
        <div className="modal-overlay" onClick={() => setSentInviteCredentials(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ background: '#fff', color: '#0f172a', border: '1px solid #e2e8f0', boxShadow: '0 20px 60px rgba(0,0,0,0.15)', width: '540px', borderRadius: '20px', overflow: 'hidden' }}>
            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #38bdf8, #0284c7)', padding: '24px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: '1.3rem', fontWeight: '800', color: '#fff' }}>✅ Invitation Sent!</div>
                <div style={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.85rem', marginTop: '4px' }}>Candidate credentials are ready below</div>
              </div>
              <button onClick={() => setSentInviteCredentials(null)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', color: '#fff', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
            </div>
            {/* Body */}
            <div style={{ padding: '28px' }}>
              <p style={{ color: '#475569', fontSize: '0.9rem', marginBottom: '20px', lineHeight: '1.6' }}>
                The email system is in <strong>test mode</strong>. Emails are captured but not delivered to actual inboxes yet.
                Share the credentials below with <strong>{sentInviteCredentials.candidateName}</strong> so they can log in.
              </p>
              {/* Credentials Box */}
              <div style={{ background: 'linear-gradient(135deg, #eff6ff, #e0f2fe)', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '20px', marginBottom: '20px' }}>
                <div style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: '#1d4ed8', marginBottom: '14px', letterSpacing: '0.5px' }}>🔐 Candidate Login Credentials</div>
                <table style={{ width: '100%', fontSize: '14px', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr>
                      <td style={{ padding: '8px 0', color: '#64748b', width: '40%', fontWeight: '600' }}>Portal:</td>
                      <td style={{ padding: '8px 0' }}><a href="http://localhost:5173/candidate-login.html" target="_blank" rel="noreferrer" style={{ color: '#2563eb' }}>http://localhost:5173/candidate-login.html</a></td>
                    </tr>
                    <tr>
                      <td style={{ padding: '8px 0', color: '#64748b', fontWeight: '600' }}>Email:</td>
                      <td style={{ padding: '8px 0', fontWeight: '700' }}>{sentInviteCredentials.candidateEmail}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: '8px 0', color: '#64748b', fontWeight: '600' }}>Password:</td>
                      <td style={{ padding: '8px 0' }}>
                        <span style={{ fontFamily: 'monospace', fontSize: '1.1rem', fontWeight: '800', background: '#fff', padding: '4px 12px', borderRadius: '6px', border: '2px solid #38bdf8', color: '#0f172a', letterSpacing: '1px' }}>
                          {sentInviteCredentials.tempPassword || '(check email logs)'}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: '8px 0', color: '#64748b', fontWeight: '600' }}>Round:</td>
                      <td style={{ padding: '8px 0', textTransform: 'capitalize', fontWeight: '600', color: '#0284c7' }}>Unified Assessment (MCQ ➔ Coding ➔ Voice)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              {sentInviteCredentials.previewUrl && (
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '14px 18px', marginBottom: '20px', fontSize: '0.85rem', color: '#92400e' }}>
                  <strong>📧 View mock email:</strong>{' '}
                  <a href={sentInviteCredentials.previewUrl} target="_blank" rel="noreferrer" style={{ color: '#2563eb', wordBreak: 'break-all' }}>
                    {sentInviteCredentials.previewUrl}
                  </a>
                </div>
              )}
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => { navigator.clipboard.writeText(`Email: ${sentInviteCredentials.candidateEmail}\nPassword: ${sentInviteCredentials.tempPassword}\nPortal: http://localhost:5173/candidate-login.html`); }}
                  style={{ background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 20px', cursor: 'pointer', fontWeight: '600', fontSize: '0.85rem', color: '#1e293b' }}
                >
                  📋 Copy Credentials
                </button>
                <button
                  onClick={() => setSentInviteCredentials(null)}
                  style={{ background: 'linear-gradient(135deg, #38bdf8, #0284c7)', border: 'none', borderRadius: '8px', padding: '10px 24px', cursor: 'pointer', fontWeight: '700', fontSize: '0.9rem', color: '#fff' }}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* POST NEW JOB MODAL */}
      {showInviteModal && inviteTargetCandidate && (
        <div className="modal-overlay" onClick={() => !inviteLoading && setShowInviteModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ background: '#FFFFFF', color: 'var(--text-primary)', border: '1px solid var(--border-color)', boxShadow: 'var(--premium-shadow)', width: '520px', borderRadius: '16px', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: 0 }}>Send Invitation</h3>
                <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Invite {inviteTargetCandidate.name} to an assessment round.</p>
              </div>
              <button onClick={() => setShowInviteModal(false)} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
            </div>
            <form onSubmit={handleSendInvite} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div>
                <label className="login-label">Candidate</label>
                <input type="text" className="login-input" value={`${inviteTargetCandidate.name} (${inviteTargetCandidate.email})`} disabled />
              </div>
              <div>
                <label className="login-label">Assessment Flow</label>
                <div style={{
                  padding: '12px 14px',
                  background: 'rgba(56, 189, 248, 0.05)',
                  border: '1px solid rgba(56, 189, 248, 0.2)',
                  borderRadius: '8px',
                  fontSize: '0.88rem',
                  color: '#075985',
                  fontWeight: '600',
                  lineHeight: '1.4'
                }}>
                  Unified Evaluation Process:<br />
                  🔵 Technical MCQ ➔ 🔵 Coding Round ➔ 🎤 Communication
                </div>
              </div>
              <div>
                <label className="login-label">Select Assessment</label>
                <select className="login-input" value={selectedInviteAssessment} onChange={(e) => setSelectedInviteAssessment(e.target.value)} disabled={inviteLoading}>
                  <option value="">-- Choose Assessment --</option>
                  {assessments.map(a => (
                    <option key={a.id} value={a.id}>{a.title}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowInviteModal(false)} disabled={inviteLoading}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={inviteLoading}>
                  {inviteLoading ? 'Sending...' : 'Send Invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isJobModalOpen && (
        <div className="modal-overlay" onClick={() => !isSubmittingJob && setIsJobModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ background: '#FFFFFF', color: 'var(--text-primary)', border: '1px solid var(--border-color)', boxShadow: 'var(--premium-shadow)', width: '600px', borderRadius: '16px', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: 0 }}>Post a New Job Opening</h3>
              <button onClick={() => setIsJobModalOpen(false)} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
            </div>
            
            <form onSubmit={handleCreateJobSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '24px', maxHeight: '65vh', overflowY: 'auto' }}>
              <div className="form-group">
                <label className="login-label">Job Title *</label>
                <input type="text" className="login-input" disabled={isSubmittingJob} value={jobForm.title} onChange={e => setJobForm({...jobForm, title: e.target.value})} placeholder="e.g. Senior Frontend Engineer" required />
                {jobErrors.title && <span style={{ color: '#ef4444', fontSize: '0.78rem' }}>{jobErrors.title}</span>}
              </div>

              <div className="form-group">
                <label className="login-label">Company Name *</label>
                <input type="text" className="login-input" disabled={isSubmittingJob} value={jobForm.companyName} onChange={e => setJobForm({...jobForm, companyName: e.target.value})} required />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="login-label">Department</label>
                  <select className="login-input" style={{ cursor: 'pointer' }} value={jobForm.department} onChange={e => setJobForm({...jobForm, department: e.target.value})}>
                    <option>Engineering</option>
                    <option>Product</option>
                    <option>Design</option>
                    <option>Data Science</option>
                    <option>Marketing</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="login-label">Location *</label>
                  <input type="text" className="login-input" value={jobForm.location} onChange={e => setJobForm({...jobForm, location: e.target.value})} placeholder="e.g. Remote, NY" required />
                </div>
              </div>

              <div className="form-group">
                <label className="login-label">Experience Required</label>
                <select className="login-input" style={{ cursor: 'pointer' }} value={jobForm.experience} onChange={e => setJobForm({...jobForm, experience: e.target.value})}>
                  <option>Entry-level</option>
                  <option>Mid-level</option>
                  <option>Senior-level</option>
                  <option>Lead/Manager</option>
                </select>
              </div>

              <div className="form-group">
                <label className="login-label">Job Description *</label>
                <textarea className="login-input" rows="4" value={jobForm.description} onChange={e => setJobForm({...jobForm, description: e.target.value})} placeholder="Write details about the role requirements..." required />
              </div>

              <div className="form-group">
                <label className="login-label">Required Skills (comma separated) *</label>
                <input type="text" className="login-input" value={jobForm.skills} onChange={e => setJobForm({...jobForm, skills: e.target.value})} placeholder="e.g. React, TypeScript, GraphQL" required />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsJobModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isSubmittingJob}>
                  {isSubmittingJob ? 'Publishing...' : 'Publish Job Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CANDIDATE DETAILS & HISTORY DRAWER */}
      {selectedCandidate && (
        <div className="drawer-backdrop open" onClick={() => setSelectedCandidate(null)}>
          <div className="drawer-content" onClick={(e) => e.stopPropagation()} style={{ width: '500px', display: 'flex', flexDirection: 'column', height: '100%', background: '#FFFFFF', color: 'var(--text-primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800' }}>Candidate Overview</h3>
              <button onClick={() => setSelectedCandidate(null)} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
            </div>

            <div style={{ flexGrow: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* Summary info */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ 
                  width: '56px', 
                  height: '56px', 
                  borderRadius: '50%', 
                  backgroundColor: 'rgba(56, 189, 248, 0.15)', 
                  color: '#38bdf8', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center', 
                  fontWeight: '800', 
                  fontSize: '1.3rem' 
                }}>
                  {(isEditingProfile ? editForm.name : selectedCandidate.name).split(' ').map(n => n[0] || '').join('')}
                </div>
                {isEditingProfile ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexGrow: 1 }}>
                    <input 
                      type="text" 
                      value={editForm.name} 
                      onChange={e => setEditForm({ ...editForm, name: e.target.value })} 
                      style={{ padding: '6px 10px', fontSize: '1.05rem', fontWeight: '700', border: '1px solid var(--border-color)', borderRadius: '6px', width: '100%', background: '#FFFFFF', color: 'var(--text-primary)' }}
                      placeholder="Full Name"
                    />
                    <input 
                      type="text" 
                      value={editForm.position} 
                      onChange={e => setEditForm({ ...editForm, position: e.target.value })} 
                      style={{ padding: '6px 10px', fontSize: '0.85rem', border: '1px solid var(--border-color)', borderRadius: '6px', width: '100%', background: '#FFFFFF', color: 'var(--text-primary)' }}
                      placeholder="Position"
                    />
                  </div>
                ) : (
                  <div>
                    <h4 style={{ margin: '0 0 4px 0', fontSize: '1.2rem', fontWeight: '800' }}>{selectedCandidate.name}</h4>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{selectedCandidate.position}</p>
                  </div>
                )}
              </div>

              {/* Status Selector */}
              <div className="glass-card" style={{ padding: '16px' }}>
                <label className="login-label" style={{ fontWeight: '700', marginBottom: '8px' }}>Change Hiring Stage</label>
                <select 
                  value={selectedCandidate.status}
                  onChange={async (e) => {
                    const newStatus = e.target.value;
                    const dateStr = new Date().toLocaleString();

                    // Call backend to update pipeline stage (server will validate threshold for shortlisting)
                    try {
                      const resp = await apiCall(`/api/pipeline/${selectedCandidate.id}/stage`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ stage: newStatus })
                      });

                      // Update local state only after server confirms
                      const updatedCands = directoryCandidates.map(c => {
                        if (c.id === selectedCandidate.id) {
                          const newHistory = [
                            { date: dateStr, event: `Status manually updated to ${newStatus.replace('_', ' ')}` },
                            ...c.history
                          ];
                          const updated = { ...c, status: newStatus, history: newHistory };
                          setSelectedCandidate(updated);
                          return updated;
                        }
                        return c;
                      });
                      setDirectoryCandidates(updatedCands);
                      persistCandidateEdits(updatedCands);
                      addToast(resp.message || `Stage updated to ${newStatus.replace('_', ' ')}!`, 'success');
                    } catch (err) {
                      console.error('Failed to update stage:', err);
                      addToast(err.message || 'Failed to update stage. See server logs.', 'error');
                    }
                  }}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none', background: '#FFFFFF', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '0.88rem' }}
                >
                  <option value="SHORTLISTED">Shortlisted</option>
                  <option value="COMMUNICATION_INVITED">Communication Invited</option>
                  <option value="COMMUNICATION_COMPLETED">Communication Completed</option>
                  <option value="COMMUNICATION_PASSED">Communication Passed</option>
                  <option value="TECHNICAL_INVITED">Technical Invited</option>
                  <option value="TECHNICAL_COMPLETED">Technical Completed</option>
                  <option value="TECHNICAL_PASSED">Technical Passed</option>
                  <option value="CODING_INVITED">Coding Invited</option>
                  <option value="CODING_COMPLETED">Coding Completed</option>
                  <option value="CODING_PASSED">Coding Passed</option>
                  <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
                  <option value="SELECTED">Selected / Hired</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>

              {/* Profile Fields List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', fontWeight: '800' }}>Candidate Information</h4>
                {isEditingProfile ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', background: 'rgba(0,0,0,0.01)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>EMAIL ADDRESS</label>
                      <input type="email" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} style={{ padding: '8px 12px', fontSize: '0.88rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: '#FFFFFF', color: 'var(--text-primary)' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>PHONE NUMBER</label>
                      <input type="text" value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} style={{ padding: '8px 12px', fontSize: '0.88rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: '#FFFFFF', color: 'var(--text-primary)' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>EXPERIENCE</label>
                      <input type="text" value={editForm.experience} onChange={e => setEditForm({ ...editForm, experience: e.target.value })} style={{ padding: '8px 12px', fontSize: '0.88rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: '#FFFFFF', color: 'var(--text-primary)' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>SOURCE CHANNEL</label>
                      <input type="text" value={editForm.source} onChange={e => setEditForm({ ...editForm, source: e.target.value })} style={{ padding: '8px 12px', fontSize: '0.88rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: '#FFFFFF', color: 'var(--text-primary)' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>APPLICATION DATE</label>
                      <input type="text" disabled style={{ padding: '8px 12px', fontSize: '0.88rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: '#f1f5f9', color: '#64748b', cursor: 'not-allowed' }} value={selectedCandidate.appliedDate} />
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'rgba(0,0,0,0.01)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px' }}>
                    {[
                      { label: 'Email Address', value: selectedCandidate.email },
                      { label: 'Phone Number', value: selectedCandidate.phone },
                      { label: 'Experience', value: selectedCandidate.experience },
                      { label: 'Source Channel', value: selectedCandidate.source },
                      { label: 'Application Date', value: selectedCandidate.appliedDate }
                    ].map((field, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>{field.label}:</span>
                        <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                          {field.label === 'Email Address' ? (
                            <a href={`mailto:${field.value}`} style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>{field.value}</a>
                          ) : field.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* History Timeline */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '1rem', fontWeight: '800' }}>Application History</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingLeft: '8px', borderLeft: '2px solid var(--border-color)', margin: '4px 0 0 10px' }}>
                  {selectedCandidate.history.map((hist, i) => (
                    <div key={i} style={{ position: 'relative' }}>
                      {/* Timeline dot */}
                      <span style={{ position: 'absolute', left: '-15px', top: '4px', width: '8px', height: '8px', borderRadius: '50%', background: '#38bdf8', border: '2px solid white' }}></span>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>{hist.date}</div>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', marginTop: '2px', fontWeight: '500' }}>{hist.event}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ padding: '20px 24px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '12px' }}>
              {isEditingProfile ? (
                <>
                  <button 
                    className="btn btn-primary" 
                    style={{ flex: 1 }}
                    onClick={() => {
                      if (!editForm.name.trim() || !editForm.email.trim()) {
                        addToast('Name and Email are required.', 'error');
                        return;
                      }
                      const updatedCands = directoryCandidates.map(c => {
                        if (c.id === selectedCandidate.id) {
                          const dateStr = new Date().toLocaleString();
                          const newHistory = [
                            { date: dateStr, event: 'Candidate profile details updated manually.' },
                            ...c.history
                          ];
                          const updated = {
                            ...c,
                            name: editForm.name,
                            email: editForm.email,
                            phone: editForm.phone,
                            position: editForm.position,
                            experience: editForm.experience,
                            source: editForm.source,
                            history: newHistory
                          };
                          setSelectedCandidate(updated);
                          return updated;
                        }
                        return c;
                      });
                      setDirectoryCandidates(updatedCands);
                      persistCandidateEdits(updatedCands);
                      setIsEditingProfile(false);
                      addToast('Profile updated successfully!', 'success');
                    }}
                  >
                    Save Changes
                  </button>
                  <button 
                    className="btn btn-secondary" 
                    style={{ flex: 1 }}
                    onClick={() => setIsEditingProfile(false)}
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button 
                    className="btn btn-outline" 
                    style={{ flex: 1, color: '#ef4444', borderColor: 'rgba(239,68,68,0.2)' }}
                    onClick={() => {
                      if (window.confirm(`Are you sure you want to delete ${selectedCandidate.name}?`)) {
                        const remaining = directoryCandidates.filter(c => c.id !== selectedCandidate.id);
                        setDirectoryCandidates(remaining);
                        persistCandidateEdits(remaining);
                        setSelectedCandidate(null);
                        addToast('Candidate deleted from directory.', 'success');
                      }
                    }}
                  >
                    Delete Profile
                  </button>
                  <button 
                    className="btn btn-secondary" 
                    style={{ flex: 1 }}
                    onClick={() => {
                      setEditForm({
                        name: selectedCandidate.name,
                        email: selectedCandidate.email,
                        phone: selectedCandidate.phone,
                        position: selectedCandidate.position,
                        experience: selectedCandidate.experience,
                        source: selectedCandidate.source
                      });
                      setIsEditingProfile(true);
                    }}
                  >
                    Edit Profile
                  </button>
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setSelectedCandidate(null)}>Close</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MANAGE JOBS MODAL */}
      {isManageJobsOpen && (
        <div className="modal-overlay" onClick={() => setIsManageJobsOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ background: '#FFFFFF', color: 'var(--text-primary)', border: '1px solid var(--border-color)', boxShadow: 'var(--premium-shadow)', width: '500px', borderRadius: '16px', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', margin: 0 }}>Manage Job Postings</h3>
              <button onClick={() => setIsManageJobsOpen(false)} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>&times;</button>
            </div>
            
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '50vh', overflowY: 'auto' }}>
              {jobs.length === 0 ? (
                <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  No jobs posted yet.
                </div>
              ) : (
                jobs.map(job => (
                  <div key={job.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border-color)', background: '#F8FAFC' }}>
                    <div>
                      <h4 style={{ margin: '0 0 4px 0', fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-primary)' }}>{job.title}</h4>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{job.department} • {job.location}</p>
                    </div>
                    <button
                      onClick={async () => {
                        if (window.confirm(`Are you sure you want to delete the job posting for "${job.title}"?`)) {
                          try {
                            await apiCall(`/api/jobs/${job.id}`, { method: 'DELETE' });
                            if (onDeleteJob) {
                              onDeleteJob(job.id);
                            }
                            addToast('Job post deleted successfully.', 'success');
                          } catch (err) {
                            addToast(err.message || 'Failed to delete job post.', 'error');
                          }
                        }
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ef4444',
                        cursor: 'pointer',
                        padding: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '6px',
                        transition: 'background 0.2s'
                      }}
                      className="hover:bg-red-50"
                      title="Delete Job Post"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              )}
            </div>
            
            <div style={{ padding: '20px 24px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setIsManageJobsOpen(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
