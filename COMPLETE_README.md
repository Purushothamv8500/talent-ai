# 🚀 TalentAI — Complete Project Documentation

**TalentAI** is an **AI-powered SaaS recruitment and talent screening platform** built with cutting-edge technologies. It provides end-to-end solutions for recruiters to manage job postings, screen candidates with multi-round assessments (technical MCQs, coding challenges, communication interviews), conduct AI mock interviews, analyze resumes with ATS scoring, and track hiring pipelines. Candidates can apply for jobs, take assessments with proctoring, participate in AI interviews with audio transcription, and view detailed assessment reports.

**Live Status**: ✅ Production-ready | 💻 Multi-tenant capable | 📊 Analytics-enabled | 🔒 Enterprise-grade security



## 📋 Table of Contents

1. [Quick Start](#-quick-start)
2. [Technology Stack](#-technology-stack)
3. [Project Structure](#-project-structure)
4. [Installation & Setup](#-installation--setup)
5. [Environment Configuration](#-environment-configuration)
6. [How the System Works](#-how-the-system-works)
7. [Database Architecture](#-database-architecture)
8. [Complete API Reference](#-complete-api-reference)
9. [Authentication & Authorization](#-authentication--authorization)
10. [Core Features & Components](#-core-features--components)
11. [Frontend Architecture](#-frontend-architecture)
12. [Backend Architecture](#-backend-architecture)
13. [Key Workflows](#-key-workflows)
14. [Security Features](#-security-features)
15. [Performance & Optimization](#-performance--optimization)
16. [Running the Application](#-running-the-application)
17. [Troubleshooting](#-troubleshooting)
18. [Testing](#-testing)
19. [Deployment](#-deployment)



## ⚡ Quick Start

```bash
# 1. Clone repository
git clone <repo-url> && cd talent-ai

# 2. Install dependencies
npm install

# 3. Setup environment
cp .env.example .env
# Edit .env with your email service & API keys

# 4. Start development server
npm run dev

# Access:
# - Recruiter: http://localhost:5173/login.html
# - Candidate: http://localhost:5173/candidate-login.html
# - API: http://localhost:5000/api
```



## 🛠️ Technology Stack

### **Frontend Stack**
| Technology | Version | Purpose | Details |
|---|---|---|---|
| **React** | 19.2.6 | UI component library | Functional components, hooks, state management |
| **React DOM** | 19.2.6 | React rendering | Web platform rendering |
| **React Router DOM** | 7.17.0 | SPA routing | Multi-page single-app experience |
| **Vite** | 8.0.12 | Build tool & dev server | Sub-100ms HMR, instant cold starts |
| **Monaco Editor** | 4.7.0 | Code editor | Syntax highlighting, autocomplete, formatting |
| **Lucide React** | 1.17.0 | Icon system | 1000+ accessible SVG icons |
| **Vanilla CSS** | - | Styling | No CSS-in-JS, pure CSS with CSS variables |

### **Backend Stack**
| Technology | Version | Purpose | Details |
|---|---|---|---|
| **Node.js** | 18+ LTS | Runtime | V8 JavaScript engine |
| **Express** | 5.2.1 | Web framework | Minimal, unopinionated, middleware-based |
| **bcryptjs** | 3.0.3 | Password hashing | 12 salt rounds, bcrypt standard |
| **jsonwebtoken** | 9.0.3 | JWT auth | Signed tokens with expiry |
| **Nodemailer** | 8.0.11 | Email delivery | SMTP, Resend, Ethereal support |
| **Puppeteer** | 25.1.0 | Web scraping | Headless browser for BCG applicants |
| **Cheerio** | 1.2.0 | HTML parsing | jQuery-like DOM manipulation |
| **Multer** | 2.1.1 | File uploads | Resume PDFs, audio recordings |
| **PDF-Parse** | 2.4.5 | PDF extraction | Text & metadata from PDF files |
| **node-fetch** | 2.7.0 | HTTP client | Fetch API for Node.js |
| **Helmet** | 8.2.0 | Security headers | HSTS, CSP, XSS protection |
| **Cookie-Parser** | 1.4.7 | Cookie handling | Parse HTTP request cookies |
| **CORS** | 2.8.6 | Cross-origin | Allow localhost:5173 & :5176 |
| **Express Rate Limit** | 8.5.2 | Brute force protection | 20 requests/15 min per IP on /login |

### **Database Stack**
| Component | Type | Purpose |
|---|---|---|
| **Custom JSON DB** | File-based | Zero external deps, instant startup |
| **Storage** | JSON files | `server/data/` directory |
| **Query Parser** | SQL-like | Mock SQL → JSON operations |
| **Persistence** | File I/O | Synchronous writes for atomicity |

### **Development & Testing**
| Tool | Version | Purpose |
|---|---|---|
| **ESLint** | 10.3.0 | Code quality & style |
| **Vitest** | 4.1.8 | Unit & integration tests |
| **Supertest** | 7.2.2 | HTTP assertion library |
| **Concurrently** | 10.0.3 | Parallel task execution |



## 📂 Project Structure

```
talent-ai/
├── 📄 index.html                    # Main landing page (SPA entry)
├── 📄 login.html                    # Recruiter authentication
├── 📄 candidate-login.html          # Candidate authentication
├── 📄 recruiter.html                # Recruiter app container
├── 📄 package.json                  # Dependencies & npm scripts
├── 📄 vite.config.js                # Build config with auth routing plugin
├── 📄 eslint.config.js              # Code quality rules
├── .env                             # Environment variables (not in git)
│
├── 📂 src/                          # FRONTEND APPLICATION
│   ├── 📄 main.jsx                  # React 19 entry point
│   ├── 📄 App.jsx                   # Main router (not typical, see index.html routes)
│   ├── 📄 AppLogin.jsx              # Auth form component
│   ├── 📄 AppRecruiter.jsx          # Recruiter SPA with React Router
│   ├── 📄 AppCandidate.jsx          # Candidate SPA with proctoring
│   ├── 📄 AppCandidateLogin.jsx     # Candidate auth form
│   ├── 📂 components/               # Reusable React components
│   │   ├── Navbar.jsx               # Top navigation bar
│   │   ├── Hero.jsx                 # Landing page hero
│   │   ├── Footer.jsx               # Footer component
│   │   ├── RecruiterSidebar.jsx     # Left navigation (recruiter)
│   │   │
│   │   ├── 🔴 RECRUITER FEATURES
│   │   ├── RecruiterDashboard.jsx   # Main recruiter dashboard (KPIs, jobs, invites)
│   │   ├── InvitationsCenter.jsx    # Send bulk assessment invitations
│   │   ├── AnalyticsDashboard.jsx   # Charts, metrics, pass rates
│   │   ├── ApplicationTracker.jsx   # View applications & pipeline status
│   │   ├── AssessmentCenter.jsx     # Create, edit, manage assessments
│   │   ├── QuestionBank.jsx         # Browse & manage questions
│   │   ├── BcgApplicants.jsx        # Scrape BCG consultant applicants
│   │   ├── HRInterviews.jsx         # Schedule interviews with candidates
│   │   ├── ReportsCenter.jsx        # Generate hiring reports
│   │   ├── SettingsCenter.jsx       # System settings
│   │   ├── ProfileCenter.jsx        # Recruiter profile
│   │   ├── NotificationsCenter.jsx  # Notification inbox
│   │   ├── JobSearch.jsx            # Job listing management
│   │   ├── ResumeAnalyzer.jsx       # Upload & analyze resumes
│   │   ├── MockInterview.jsx        # Conduct mock interviews
│   │   ├── TechnicalAssessment.jsx  # View tech assessment submissions
│   │   ├── ExamSessions.jsx         # Monitor exam sessions
│   │   ├── CodingRound.jsx          # View coding submissions
│   │   ├── CommunicationRounds.jsx  # View communication evals
│   │   ├── CodeEditor.jsx           # Monaco editor wrapper
│   │   ├── AssessmentResultsView.jsx # Display score reports
│   │   │
│   │   └── 🟢 CANDIDATE FEATURES (in candidate/ subfolder)
│   │       ├── CandidateDashboard.jsx    # Home page, job list
│   │       ├── CandidateLogin.jsx        # Login for candidates
│   │       ├── AssessmentInstructions.jsx # Pre-exam rules & setup
│   │       ├── MCQAssessment.jsx         # Round 1: Multiple choice Q&A
│   │       ├── CodingAssessment.jsx      # Round 2: Coding challenges
│   │       ├── CommunicationAssessment.jsx # Round 3: Video interview
│   │       ├── CameraProctor.jsx         # Camera/audio setup
│   │       └── AssessmentResult.jsx      # View final scores & feedback
│   │
│   ├── 📂 styles/                   # Global styling
│   │   ├── main.css                 # Main styles
│   │   ├── components.css           # Component-specific
│   │   ├── variables.css            # CSS custom properties
│   │   └── animations.css           # Keyframe animations
│   │
│   ├── 📂 utils/                    # Utility functions
│   │   └── api.js                   # Fetch wrapper + auto-login
│   │
│   ├── App.css
│   ├── AppLogin.css
│   ├── Hero.css
│   └── index.css
│
├── 📂 server/                       # BACKEND APPLICATION
│   ├── 📄 index.js                  # Express setup, routes, middleware
│   ├── 📄 db.js                     # Custom JSON database driver (120+ lines)
│   │
│   ├── 📂 controllers/              # Route handlers (17 controllers)
│   │   ├── authController.js        # register, login, refresh, verify-email, reset-password, google, getProfile
│   │   ├── jobController.js         # getJobs, createJob, deleteJob
│   │   ├── candidateController.js   # login, profile, assessment, saveAnswer, saveCode, submitAssessment, getResult
│   │   ├── assessmentController.js  # createAssessment, getAssessments, assignAssessment, submitTechnicalResult, submitCodingResult
│   │   ├── resumeController.js      # analyzeResume (PDF parsing)
│   │   ├── interviewController.js   # createInterviewReport, getAssessments
│   │   ├── communicationController.js # inviteCommunicationRound, submitCommunicationResult
│   │   ├── scheduleController.js    # scheduleInterview, rescheduleInterview, cancelInterview
│   │   ├── pipelineController.js    # updateCandidateStage, getCandidatePipeline, getPipelineOverview
│   │   ├── bcgController.js         # getBcgApplicants (web scraper)
│   │   ├── questionController.js    # getQuestionBank, generateNewQuestions
│   │   ├── invitationController.js  # sendInvitation (email with temp password)
│   │   └── notificationController.js # (routes in main index.js)
│   │
│   ├── 📂 services/                 # Business logic
│   │   ├── emailService.js          # sendEmail, executeEmailSend, retry worker, Resend/SMTP/Ethereal
│   │   ├── notificationService.js   # createNotification, getNotificationsForUser, markAsRead
│   │   ├── bcgScraper.js            # Puppeteer web scraping logic
│   │   ├── aiQuestionService.js     # AI-powered question generation
│   │   └── ...                      # More as needed
│   │
│   ├── 📂 middleware/               # Express middleware
│   │   └── auth.js                  # authenticateToken, requireRecruiter, loginRateLimiter (20req/15min)
│   │
│   ├── 📂 data/                     # JSON database files (21 files)
│   │   ├── users.json               # Users with roles: recruiter / candidate
│   │   ├── jobs.json                # Job postings
│   │   ├── assessments.json         # Assessment templates
│   │   ├── assessment_templates.json
│   │   ├── technical_questions.json # MCQ question bank
│   │   ├── coding_questions.json    # Coding challenge questions
│   │   ├── communication_questions.json # Video interview prompts
│   │   ├── coding_test_cases.json   # Automated test cases for code
│   │   ├── technical_results.json   # MCQ submission scores
│   │   ├── coding_results.json      # Coding challenge submissions
│   │   ├── communication_results.json # Video eval results
│   │   ├── coding_results.json      # Transcriptions & scoring
│   │   ├── resumes.json             # Uploaded resume metadata
│   │   ├── interviews.json          # Interview logs
│   │   ├── interview_schedules.json # Calendar bookings
│   │   ├── email_logs.json          # Email delivery tracking
│   │   ├── notifications.json       # In-app notification queue
│   │   ├── question_categories.json # Question taxonomy
│   │   ├── candidate_assigned_questions.json
│   │   ├── assessment_attempts.json
│   │   ├── assessment_question_mapping.json
│   │   └── directory_candidates.json # UI-persisted custom candidate list
│
├── 📂 tests/                        # Test files
│   └── api.test.js                  # Vitest + Supertest API tests
│
├── 📂 uploads/                      # Temporary file storage
│   └── (resume PDFs, audio recordings)
│
└── 📂 public/                       # Static assets
   └── (favicon, images, etc)
```



## 📥 Installation & Setup

### **Prerequisites**
- **Node.js 18+** (verify: `node -v`)
- **npm 9+** (verify: `npm -v`)
- **Git** for version control
- **OpenAI API Key** (for resume analysis & question generation)
- **Gmail/SMTP Account** (for email delivery) OR Resend.com account

### **Step-by-Step Installation**

```bash
# 1. Clone the repository
git clone https://github.com/your-repo/talent-ai.git
cd talent-ai

# 2. Install all dependencies
npm install

# 3. Create .env file (see next section)
cp .env.example .env
nano .env  # Edit with your API keys & SMTP credentials

# 4. Create upload directory (for resumes & recordings)
mkdir -p uploads

# 5. Start the application
npm run dev
# This runs both backend (port 5000) and frontend (port 5173) in parallel

# 6. Access the application
# Open browser to http://localhost:5173
```

### **Project Structure After Installation**
```
talent-ai/
├── node_modules/        # Dependencies
├── .git/               # Git history
├── .env                # Configuration (create from .env.example)
├── uploads/            # Temp file storage (created on first run)
├── server/             # Backend Express server
├── src/                # Frontend React code
├── tests/              # Test files
└── package.json        # Project metadata
```

---


## 🔧 Environment Configuration

### **.env File Setup**

Create `.env` file in project root with the following variables:

```bash
# ====== SERVER CONFIG ======
PORT=5000
NODE_ENV=development
JWT_SECRET=talentai_super_secret_key_1234
JWT_REFRESH_SECRET=talentai_super_refresh_key_5678

# ====== SMTP (EMAIL DELIVERY) ======
# Option 1: Gmail SMTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password  # Use App Password, not regular password!
SMTP_FROM="Talent AI" <your-email@gmail.com>

# Option 2: Resend.com (Recommended for production)
RESEND_API_KEY=re_xxxxxxxxxxxxx
RESEND_FROM_EMAIL=onboarding@resend.dev

# Option 3: Ethereal (Test emails - no real delivery)
# Leave SMTP_HOST empty to auto-use Ethereal

# ====== OPENAI (RESUME ANALYSIS & AI QUESTIONS) ======
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxx

# ====== GOOGLE OAUTH (Optional) ======
GOOGLE_CLIENT_ID=xxxxxxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxxxxxxxxxxx

# ====== DATABASE ======
# Currently uses JSON files in server/data/ (no external DB needed)
DB_TYPE=json  # Change to 'mongodb' if needed in future

# ====== FEATURE FLAGS ======
ENABLE_BCG_SCRAPER=true       # Web scraping for BCG applicants
ENABLE_AUDIO_TRANSCRIPTION=true  # OpenAI Whisper for audio
ENABLE_RESUME_ANALYSIS=true   # PDF parsing & ATS scoring
```

### **Gmail App Password Setup** (Recommended)

1. Enable 2-Factor Authentication on your Google Account
2. Go to [Google App Passwords](https://myaccount.google.com/apppasswords)
3. Select "Mail" and "Windows Computer" → Generate
4. Copy the 16-character password to `SMTP_PASS` in `.env`
5. Use `SMTP_USER=your-email@gmail.com` (regular email)

### **Resend Setup** (Best for Production)

1. Sign up at [resend.com](https://resend.com)
2. Create API key in dashboard
3. Verify your domain (or use onboarding@resend.dev for testing)
4. Set `RESEND_API_KEY` in `.env`
5. Set `RESEND_FROM_EMAIL` (must match verified domain)

---


## 🏗️ How the System Works

### **High-Level Architecture**

```
┌─────────────────────────────────────────────────────────────┐
│                     TALENT AI PLATFORM                       │
├─────────────────────┬───────────────────────────────────────┤
│      FRONTEND       │         BACKEND                        │
│   (React SPA)       │     (Express Server)                   │
├─────────────────────┼───────────────────────────────────────┤
│ Vite + React 19     │ Node.js + Express 5.2.1                │
│ - Recruiter App     │ - JWT Authentication                   │
│ - Candidate App     │ - 45+ REST API Endpoints               │
│ - Landing Page      │ - File uploads (Multer)                │
│                     │ - Email service (Nodemailer)           │
│ Monaco Editor       │ - Web scraper (Puppeteer)              │
│ Proctoring logic    │ - PDF parser (PDF-Parse)               │
│                     │ - AI integration (OpenAI)              │
│                     │ - Helmet + CORS security               │
├─────────────────────┼───────────────────────────────────────┤
│   HTTP/WebSocket    │                                        │
│   (localhost:5173)  │    (localhost:5000)                    │
├─────────────────────┼───────────────────────────────────────┤
│                    JSON DATABASE                             │
│          (server/data/*.json files)                          │
│  - Users, Jobs, Assessments, Results, Emails, etc.          │
└─────────────────────────────────────────────────────────────┘
```

### **Request Flow Example: Candidate Login**

```
1. Candidate enters email & password on /candidate-login.html
   └→ AppCandidateLogin.jsx form submission

2. Frontend calls POST /api/candidate/login (NO auth)
   └→ Request: {email, password}

3. Backend (candidateController.js)
   a. Find user in users.json by email
   b. Compare password with bcrypt hash
   c. Generate JWT token (15min expiry)
   d. Return {user, token, assessment_id}

4. Frontend stores JWT in localStorage + cookie
   └→ Redirects to /candidate/assessment/:id

5. Assessment page fetches GET /api/candidate/assessment
   └→ Request includes Authorization header with JWT
   └→ Middleware (auth.js) verifies token
   └→ Returns assessment questions & instructions
```

### **Assessment Execution Flow**

```
┌─ TECHNICAL ROUND (MCQ)
│  ├─ Fetch questions
│  ├─ User selects answers (saved locally)
│  ├─ Timeout → auto-submit
│  └─ POST /api/assessments/submit-technical
│     └─ Backend: Check answers, calculate score
│     └─ Return: {score, passed, breakdown}
│
├─ CODING ROUND
│  ├─ Fetch problems (Monaco Editor)
│  ├─ User writes code (auto-saved)
│  ├─ Optional: Test locally with test cases
│  └─ POST /api/assessments/submit-coding
│     └─ Backend: Run test cases, check output
│     └─ Return: {score, test_results, feedback}
│
└─ COMMUNICATION ROUND
   ├─ Display video prompt
   ├─ Start camera + audio recording
   ├─ User records response (30-60 sec)
   └─ POST /api/communication/submit
      └─ Backend: Save video, transcribe with Whisper
      └─ Return: {submitted, transcription, feedback}
```

---


## 🎯 How the System Works

### **Complete Application Flow**

```
┌─────────────────────────────────────────────────────────────┐
│                  TALENT AI SYSTEM FLOW                      │
└─────────────────────────────────────────────────────────────┘

1. USER REGISTRATION
  ├── Candidate/Recruiter signs up
  ├── Password hashed with bcrypt (12 salt rounds)
  ├── Account created in users.json
  └── JWT tokens generated (access + refresh)

2. JOB POSTING (Recruiter)
  ├── Recruiter creates job posting
  ├── Job stored in jobs.json
  ├── Job visible on candidate job board
  └── Candidates can apply

3. CANDIDATE SCREENING (Recruiter)
  ├── Recruiter views applications
  ├── Can invite candidates to assessments
  ├── Sends invitation emails with temp credentials
  ├── Email includes assessment link + password
  └── Password hashed in users.json after successful email send

4. CANDIDATE ASSESSMENT (Candidate)
  ├── Candidate receives invitation email
  ├── Logs in with provided credentials
  ├── Takes technical assessment (MCQs)
  │  ├── Python/AI/SQL questions
  │  ├── Submits answers
  │  └── Auto-scored against answer key
  ├── Takes coding assessment
  │  ├── Monaco Editor for code writing
  │  ├── Submits code
  │  └── Auto-tested against test cases
  ├── Takes communication round
  │  ├── Video interview with prompts
  │  ├── Answers recorded & transcribed (Whisper API)
  │  └── AI evaluates communication & behavioral skills
  └── Results stored in technical_results.json / coding_results.json

5. CANDIDATE INTERVIEW (Optional)
  ├── Recruiter schedules interview
  ├── Interview link sent to candidate
  ├── Video/Audio call conducted
  ├── Interview recording analyzed
  └── Report generated

6. RESUME ANALYSIS (Optional)
  ├── Candidate uploads resume (PDF)
  ├── PDF parsed & text extracted
  ├── ATS scoring calculated
  ├── Skills extracted automatically
  ├── Results stored in resumes.json
  └── Presented to recruiter in dashboard

7. PIPELINE MANAGEMENT (Recruiter)
  ├── View all candidates at stages:
  │  ├── Applied
  │  ├── Screening
  │  ├── Technical Assessment Assigned
  │  ├── Communication Round Invited
  │  ├── Interview Scheduled
  │  └── Offer
  ├── Move candidates between stages
  ├── Send follow-up communications
  └── Track KPIs & analytics

8. REPORTING & ANALYTICS
  ├── Recruiter dashboard shows:
  │  ├── Total applications
  │  ├── Screening pass rate
  │  ├── Assessment average scores
  │  ├── Time-to-hire metrics
  │  └── Candidate sources breakdown
  └── Candidate views assessment reports
```

### **Core Business Logic**

#### **1. Authentication System**
```
Registration → Password Hash → JWT Generate → Tokens Stored
   ↓
Login → Password Verify (bcrypt) → JWT Generate → Cookies Set
   ↓
Protected Routes → JWT Verify → Role Check (RBAC) → Access Granted
```

#### **2. Assessment Workflow**
```
Create Assessment → Define Questions → Assign to Candidates
   ↓
Send Invitations → Email with Credentials → Candidate Login
   ↓
Take Assessment → Submit Answers → Auto-Score → Store Results
   ↓
Generate Report → Present to Recruiter/Candidate → Analytics Update
```

#### **3. Email Delivery System**
```
Queue Email → Log to Database → Attempt Send via SMTP/Resend
   ↓
Success? → Mark "Sent" → Update candidate status
   ↓
Failure? → Schedule Retry (5 min, 15 min, 1 hr) → Max 3 attempts
   ↓
All Retries Failed? → Mark "Failed" → Manual review needed
```



## 🗄️ Database Architecture

### **Database Files (JSON-based)**

All data is stored as JSON files in `server/data/`:

#### **users.json**
```json
{
 "id": 1,
 "name": "Alice Recruiter",
 "email": "alice@company.com",
 "password_hash": "$2b$12$...",
 "role": "recruiter",
 "created_at": "2026-06-11T08:00:00Z",
 "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
 "status": "active",
 "failedLoginAttempts": 0
}
```

#### **jobs.json**
```json
{
 "id": 1,
 "title": "Senior Python Developer",
 "description": "Build scalable backends...",
 "company": "TechCorp",
 "location": "Remote",
 "salary_min": 100000,
 "salary_max": 150000,
 "skills_required": ["Python", "FastAPI", "PostgreSQL"],
 "created_by": 1,
 "created_at": "2026-06-11T08:00:00Z",
 "status": "active"
}
```

#### **assessments.json**
```json
{
 "id": 1,
 "title": "Python Technical Assessment",
 "description": "Test Python skills",
 "type": "technical",
 "duration_minutes": 90,
 "questions": [1, 2, 3],
 "passing_score": 70,
 "created_by": 1,
 "created_at": "2026-06-11T08:00:00Z"
}
```

#### **technical_results.json**
```json
{
 "id": 1,
 "candidate_id": 5,
 "assessment_id": 1,
 "answers": {
   "question_1": "A",
   "question_2": "B",
   "question_3": "C"
 },
 "score": 85,
 "percentage": 85,
 "status": "completed",
 "submitted_at": "2026-06-11T09:30:00Z"
}
```

#### **coding_results.json**
```json
{
 "id": 1,
 "candidate_id": 5,
 "assessment_id": 1,
 "questions": [
   {
     "id": 1,
     "title": "Two Sum Problem",
     "submitted_code": "def solution(nums):\n  ...",
     "test_cases_passed": 8,
     "test_cases_total": 10,
     "status": "partial"
   }
 ],
 "submitted_at": "2026-06-11T10:00:00Z"
}
```

#### **communication_results.json**
```json
{
 "id": 1,
 "candidate_id": 5,
 "assessment_id": 1,
 "questions": [
   {
     "id": 1,
     "prompt": "Tell us about yourself",
     "response_audio_url": "/uploads/response_1.mp3",
     "transcription": "I am a senior Python developer...",
     "clarity_score": 9,
     "fluency_score": 8,
     "relevance_score": 9
   }
 ],
 "overall_score": 8.7,
 "submitted_at": "2026-06-11T11:00:00Z"
}
```

#### **resumes.json**
```json
{
 "id": 1,
 "candidate_id": 5,
 "filename": "alice_resume.pdf",
 "file_path": "/uploads/alice_resume.pdf",
 "extracted_text": "Alice Smith...",
 "skills_found": ["Python", "React", "PostgreSQL"],
 "ats_score": 82,
 "uploaded_at": "2026-06-11T09:00:00Z"
}
```

#### **email_logs.json**
```json
{
 "id": 1,
 "candidate_id": 5,
 "recipient_email": "candidate@example.com",
 "subject": "Your Technical Assessment Invitation",
 "body": "<html>...</html>",
 "type": "assessment_invite",
 "status": "sent",
 "retry_count": 0,
 "created_at": "2026-06-11T08:00:00Z",
 "sent_at": "2026-06-11T08:05:00Z",
 "provider_message_id": "<message_id@provider.com>"
}
```

#### **interview_schedules.json**
```json
{
 "id": 1,
 "candidate_id": 5,
 "recruiter_id": 1,
 "scheduled_at": "2026-06-15T14:00:00Z",
 "duration_minutes": 60,
 "meeting_link": "https://meet.google.com/...",
 "status": "scheduled",
 "created_at": "2026-06-11T08:00:00Z"
}
```

#### **notifications.json**
```json
{
 "id": 1,
 "user_id": 5,
 "type": "assessment_assigned",
 "title": "New Assessment Available",
 "message": "You have been assigned a technical assessment",
 "is_read": false,
 "created_at": "2026-06-11T08:00:00Z"
}
```



## 📡 API Reference

### **Base URL**
```
http://localhost:5000/api
```

### **Authentication Endpoints**

 **Base URL**: `http://localhost:5000/api`
 **Auth**: Cookie-based JWT (accessToken) or Authorization header `Bearer <token>`
 **Rate Limit**: 20 requests per 15 minutes on `/api/auth/login`
 
 ### **🔐 Authentication Routes** (`authController.js`)
 
 | Endpoint | Method | Auth | Description | Request | Response |
 |----------|--------|------|-------------|---------|----------|
 | `/auth/register` | POST | ❌ | Create recruiter account | `{email, password, name}` | `{user, token}` |
 | `/auth/verify-email` | POST | ❌ | Verify email token | `{token}` | `{verified: true}` |
 | `/auth/login` | POST | ❌ | Recruiter/admin login | `{email, password}` | `{user, token, refreshToken}` |
 | `/auth/google` | POST | ❌ | OAuth with Google | `{tokenId}` | `{user, token}` |
 | `/auth/refresh` | POST | ✅ | Refresh access token | `{}` | `{token}` (15m expiry) |
 | `/auth/logout` | POST | ✅ | Clear session | `{}` | `{success: true}` |
 | `/auth/forgot-password` | POST | ❌ | Send password reset email | `{email}` | `{message: 'Email sent'}` |
 | `/auth/reset-password` | POST | ❌ | Reset password with token | `{token, password}` | `{success: true}` |
 | `/auth/me` | GET | ✅ | Get current user profile | - | `{id, name, email, role, ...}` |
 
 ### **👥 Candidate Routes** (`candidateController.js`)
 
 | Endpoint | Method | Auth | Description | Request | Response |
 |----------|--------|------|-------------|---------|----------|
 | `/candidate/login` | POST | ❌ | Candidate login with email & temp password | `{email, password}` | `{user, token, assessment_id}` |
 | `/candidate/profile` | GET | ✅ | Get candidate profile | - | `{name, email, assigned_assessment_id, ...}` |
 | `/candidate/assessment` | GET | ✅ | Get current assessment details | - | `{id, rounds, questions, timeLimit}` |
 | `/candidate/save-answer` | POST | ✅ | Save MCQ answer | `{question_id, answer, assessment_id}` | `{saved: true}` |
 | `/candidate/save-code` | POST | ✅ | Save coding solution | `{question_id, code, language, assessment_id}` | `{saved: true}` |
 | `/candidate/save-recording` | POST | ✅ | Save communication video/audio | `{question_id, recordingUrl, assessment_id}` | `{saved: true}` |
 | `/candidate/log-warning` | POST | ✅ | Log proctoring violation (tab switch, fullscreen exit) | `{assessment_id, warnings_count}` | `{violations_logged: true, auto_submit?: true}` |
 | `/candidate/start-section` | POST | ✅ | Mark section as started | `{section_type, assessment_id}` | `{started: true, timer_start}` |
 | `/candidate/submit` | POST | ✅ | Submit completed assessment | `{assessment_id}` | `{submitted: true, result_url}` |
 | `/candidate/result` | GET | ✅ | Get final assessment results | - | `{score, passed, feedback, breakdown}` |
 
 ### **💼 Job Routes** (`jobController.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/jobs` | GET | ❌ | - | List all jobs | - | `[{id, title, company, location, description, salary_range}]` |
 | `/jobs` | POST | ✅ | recruiter | Create new job posting | `{title, description, location, salary_range, skills}` | `{id, ...job_data}` |
 | `/jobs/:id` | DELETE | ✅ | recruiter | Delete job posting | - | `{deleted: true}` |
 
 ### **📋 Assessment Routes** (`assessmentController.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/assessments` | GET | ✅ | recruiter | Get all assessments (recruiter's) | `?status=draft\|published` | `[{id, title, rounds, questions, created_at}]` |
 | `/assessments` | POST | ✅ | recruiter | Create new assessment | `{title, description, rounds, time_limit, passing_score}` | `{id, ...assessment}` |
 | `/assessments/:id` | GET | ✅ | - | Get assessment details | - | `{id, title, rounds: [technical, coding, communication]}` |
 | `/assessments/:id` | PUT | ✅ | recruiter | Update assessment | `{title, description, rounds, ...}` | `{id, ...updated}` |
 | `/assessments/:id/duplicate` | POST | ✅ | recruiter | Clone assessment | `{}` | `{id, title: 'Copy of...', ...}` |
 | `/assessments/:id/delete` | DELETE | ✅ | recruiter | Delete assessment | - | `{deleted: true}` |
 | `/assessments/:id/assign` | POST | ✅ | recruiter | Assign assessment to candidate | `{candidate_email, temp_password}` | `{assigned: true, assessment_id}` |
 | `/assessments/:id/submissions` | GET | ✅ | recruiter | Get all submissions for assessment | - | `[{candidate_id, score, submitted_at, ...}]` |
 | `/assessments/my-assessment` | GET | ✅ | - | Get candidate's assigned assessment | - | `{id, rounds, questions, time_limit}` |
 | `/assessments/submit-technical` | POST | ✅ | - | Submit MCQ round | `{assessment_id, answers: {q_id: answer}}` | `{score, passed, breakdown}` |
 | `/assessments/submit-coding` | POST | ✅ | - | Submit coding round | `{assessment_id, solutions: {q_id: {code, language}}}` | `{score, test_results, feedback}` |
 
 ### **🎤 Communication Round Routes** (`communicationController.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/communication/invite` | POST | ✅ | recruiter | Invite candidate for communication round | `{candidate_id, assessment_id}` | `{invitation_sent: true}` |
 | `/communication/submit` | POST | ✅ | - | Submit communication round video | `{assessment_id, video_url, transcription}` | `{submitted: true}` |
 | `/communication/results` | GET | ✅ | recruiter | Get communication eval results | - | `[{candidate_id, score, feedback}]` |
 
 ### **📝 Resume Routes** (`resumeController.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/resumes/analyze` | POST | ✅ | - | Upload & analyze resume (PDF) | `FormData: {resume: File}` | `{extracted_text, ats_score, skills, experience}` |
 
 ### **🎯 Interview Routes** (`interviewController.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/interviews/report` | POST | ✅ | - | Create interview report | `{candidate_id, interviewer_notes, rating}` | `{id, created_at}` |
 | `/interviews/assessments` | GET | ✅ | recruiter | Get all assessments for interview setup | - | `[{id, title, type}]` |
 
 ### **📅 Schedule Routes** (`scheduleController.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/schedules` | POST | ✅ | recruiter | Schedule interview | `{candidate_id, date, time, interviewer_id}` | `{id, scheduled_at}` |
 | `/schedules/:id` | PUT | ✅ | recruiter | Reschedule interview | `{date, time}` | `{id, rescheduled_at}` |
 | `/schedules/:id` | DELETE | ✅ | recruiter | Cancel interview | - | `{cancelled: true}` |
 | `/schedules` | GET | ✅ | recruiter | Get all interview schedules | - | `[{id, candidate_id, date, time}]` |
 | `/schedules/my-schedule` | GET | ✅ | - | Get candidate's scheduled interviews | - | `[{id, date, time, interviewer}]` |
 
 ### **🔀 Pipeline Routes** (`pipelineController.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/pipeline/:candidateId/stage` | PUT | ✅ | recruiter | Update candidate's pipeline stage | `{stage: 'applied\|shortlisted\|interview\|offer\|rejected'}` | `{updated: true}` |
 | `/pipeline/overview` | GET | ✅ | recruiter | Get pipeline overview (counts by stage) | - | `{applied: 10, shortlisted: 5, interview: 2, ...}` |
 | `/pipeline/:candidateId` | GET | ✅ | - | Get candidate's pipeline history | - | `[{stage, timestamp, notes}]` |
 
 ### **❓ Question Bank Routes** (`questionController.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/questions` | GET | ✅ | recruiter | Get all questions (bank) | `?category=technical\|coding\|communication` | `[{id, text, category, difficulty}]` |
 | `/questions/generate` | POST | ✅ | recruiter | Generate new AI questions | `{topic, difficulty, count, category}` | `[{generated questions}]` |
 | `/questions/save` | POST | ✅ | recruiter | Save generated questions to bank | `{questions: []}` | `{saved: count}` |
 
 ### **📨 Invitation Routes** (`invitationController.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/invitations/send` | POST | ✅ | recruiter | Send assessment invite to candidate | `{candidate_email, assessment_id, round_type}` | `{invited: true, temp_password}` |
 
 ### **🕷️ BCG Scraper Routes** (`bcgController.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/candidates/bcg` | GET | ✅ | recruiter | Scrape BCG applicants (Puppeteer) | - | `[{name, title, location, profile_url}]` |
 
 ### **🔔 Notification Routes** (routes in `index.js`, service: `notificationService.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/notifications` | GET | ✅ | - | Get user notifications | - | `[{id, message, type, timestamp, read}]` |
 | `/notifications/:id/read` | PUT | ✅ | - | Mark notification as read | - | `{id, read: true}` |
 
 ### **📂 Directory Candidates Routes** (routes in `index.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/candidates/directory` | GET | ✅ | recruiter | Get custom saved candidate directory | - | `[{name, email, notes}]` |
 | `/candidates/directory` | POST | ✅ | recruiter | Save custom candidate directory | `[{candidate objects}]` | `{success: true}` |
 
 ### **📧 Email Logs Routes** (routes in `index.js`)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/emails/logs` | GET | ✅ | recruiter | Get all email delivery logs | - | `[{id, to, subject, status, timestamp, provider}]` |
 
 ### **🎙️ Audio Transcription Routes** (routes in `index.js`, uses OpenAI Whisper)
 
 | Endpoint | Method | Auth | Role | Description | Request | Response |
 |----------|--------|------|------|-------------|---------|----------|
 | `/transcribe` | POST | ✅ | - | Transcribe audio file (Whisper API) | `FormData: {audio: File}` | `{text: 'transcribed text'}` |

#### `POST /auth/register`
Register a new user (candidate or recruiter)
```bash
curl -X POST http://localhost:5000/api/auth/register \
 -H "Content-Type: application/json" \
 -d '{
   "name": "John Doe",
   "email": "john@example.com",
   "password": "SecurePass123!",
   "role": "candidate"
 }'
```

#### `POST /auth/login`
Login and receive access token + refresh token
```bash
curl -X POST http://localhost:5000/api/auth/login \
 -H "Content-Type: application/json" \
 -d '{
   "email": "john@example.com",
   "password": "SecurePass123!"
 }'
```

#### `POST /auth/refresh`
Refresh expired access token
```bash
curl -X POST http://localhost:5000/api/auth/refresh \
 -H "Content-Type: application/json" \
 -d '{
   "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
 }'
```

#### `GET /auth/me`
Get current user profile
```bash
curl -X GET http://localhost:5000/api/auth/me \
 -H "Authorization: Bearer {ACCESS_TOKEN}"
```

### **Job Management Endpoints**

#### `GET /jobs`
List all active jobs
```bash
curl -X GET http://localhost:5000/api/jobs
```

#### `POST /jobs`
Create a new job (recruiter only)
```bash
curl -X POST http://localhost:5000/api/jobs \
 -H "Authorization: Bearer {ACCESS_TOKEN}" \
 -H "Content-Type: application/json" \
 -d '{
   "title": "Senior Developer",
   "description": "Build amazing products",
   "company": "TechCorp",
   "location": "Remote",
   "salary_min": 100000,
   "salary_max": 150000,
   "skills_required": ["Python", "React"]
 }'
```

#### `DELETE /jobs/:id`
Delete a job posting (recruiter only)
```bash
curl -X DELETE http://localhost:5000/api/jobs/1 \
 -H "Authorization: Bearer {ACCESS_TOKEN}"
```

### **Assessment Endpoints**

#### `GET /assessments`
List all assessments
```bash
curl -X GET http://localhost:5000/api/assessments
```

#### `POST /assessments`
Create an assessment (recruiter only)
```bash
curl -X POST http://localhost:5000/api/assessments \
 -H "Authorization: Bearer {ACCESS_TOKEN}" \
 -H "Content-Type: application/json" \
 -d '{
   "title": "Python Technical Assessment",
   "description": "Test Python skills",
   "type": "technical",
   "duration_minutes": 90,
   "questions": [1, 2, 3],
   "passing_score": 70
 }'
```

#### `POST /assessments/:id/assign`
Assign assessment to candidate
```bash
curl -X POST http://localhost:5000/api/assessments/1/assign \
 -H "Authorization: Bearer {ACCESS_TOKEN}" \
 -H "Content-Type: application/json" \
 -d '{
   "candidateId": 5,
   "candidateEmail": "candidate@example.com"
 }'
```

### **Resume Analysis Endpoints**

#### `POST /resumes/analyze`
Upload and analyze resume
```bash
curl -X POST http://localhost:5000/api/resumes/analyze \
 -H "Authorization: Bearer {ACCESS_TOKEN}" \
 -F "resume=@resume.pdf"
```

### **Interview Endpoints**

#### `GET /interviews/assessments`
Get assessment data for interviews
```bash
curl -X GET http://localhost:5000/api/interviews/assessments \
 -H "Authorization: Bearer {ACCESS_TOKEN}"
```

#### `POST /interviews/report`
Generate interview report
```bash
curl -X POST http://localhost:5000/api/interviews/report \
 -H "Authorization: Bearer {ACCESS_TOKEN}" \
 -H "Content-Type: application/json" \
 -d '{
   "candidateId": 5,
   "assessmentId": 1,
   "score": 85,
   "feedback": "Strong technical skills..."
 }'
```

### **Communication Round Endpoints**

#### `POST /communication/invite`
Invite candidate to communication round
```bash
curl -X POST http://localhost:5000/api/communication/invite \
 -H "Authorization: Bearer {ACCESS_TOKEN}" \
 -H "Content-Type: application/json" \
 -d '{
   "candidateId": 5,
   "jobId": 1
 }'
```

### **Schedule Endpoints**

#### `POST /schedule/book`
Book an interview slot
```bash
curl -X POST http://localhost:5000/api/schedule/book \
 -H "Authorization: Bearer {ACCESS_TOKEN}" \
 -H "Content-Type: application/json" \
 -d '{
   "candidateId": 5,
   "scheduledAt": "2026-06-15T14:00:00Z",
   "durationMinutes": 60
 }'
```

### **Pipeline Endpoints**

#### `GET /pipeline`
Get candidate pipeline
```bash
curl -X GET http://localhost:5000/api/pipeline \
 -H "Authorization: Bearer {ACCESS_TOKEN}"
```

#### `POST /pipeline/move`
Move candidate to next stage
```bash
curl -X POST http://localhost:5000/api/pipeline/move \
 -H "Authorization: Bearer {ACCESS_TOKEN}" \
 -H "Content-Type: application/json" \
 -d '{
   "candidateId": 5,
   "newStage": "Interview Scheduled"
 }'
```



| **500** | Server error | Check terminal logs & database files |

### **JWT Token Flow**

```
1. USER REGISTRATION / LOGIN
   └─ POST /api/auth/register OR /api/auth/login
      Request: {email, password}
      Response: {user: {...}, token: "JWT", refreshToken: "JWT"}

2. TOKEN STORAGE (Browser)
   ├─ accessToken → HttpOnly Cookie (15-min expiry)
   └─ refreshToken → LocalStorage (7-day expiry)

3. AUTHENTICATED REQUESTS
   └─ GET /api/candidate/assessment
      Headers: {Authorization: "Bearer <accessToken>"}
      └─ Middleware (auth.js) verifies token signature & expiry
      └─ If valid: req.user = {id, email, role, name}
      └─ If expired: Return 401 "Session expired"

4. TOKEN REFRESH (When accessToken expires)
   └─ POST /api/auth/refresh (with refreshToken in cookie)
      Response: {token: "new JWT"} (15-min expiry)

5. LOGOUT
   └─ POST /api/auth/logout
      └─ Clear cookies & localStorage
```

### **Role-Based Access Control (RBAC)**

#### **Recruiter Role** (`role: 'recruiter'`)

**Permissions:**
- Create, read, update, delete jobs
- Create & manage assessments
- Assign assessments to candidates
- View all candidate results & analytics
- Generate AI questions
- Manage communication rounds
- Schedule & reschedule interviews
- Update hiring pipeline stages

**Middleware Protection:**
```javascript
app.post('/api/assessments', authenticateToken, requireRecruiter, controller)
  // ↑ Both middleware must pass
```

#### **Candidate Role** (`role: 'candidate'`)

**Permissions:**
- Apply for jobs
- Take assigned assessments
- View assessment results
- Schedule communication rounds
- Upload resumes

**NO Access To:**
- Job creation
- Assessment management
- Viewing other candidates' results
- Pipeline management

### **Candidate Login with Temp Password** (Special Case)

Candidates don't have accounts until invited. The flow:

```
1. Recruiter sends assessment invitation
   └─ POST /api/invitations/send {candidate_email, assessment_id}
   └─ Controller generates: tempPassword = crypto.randomBytes(6).toString('base64url')
   └─ Hash with bcrypt (12 salt rounds)
   └─ Store hash in users.json under new candidate account
   └─ Send email with tempPassword + login link

2. Candidate receives email
   └─ Email contains: "Your login password is: dTook4Xz"

3. Candidate clicks link → /candidate-login.html
   └─ Enters email & password from email
   └─ POST /api/candidate/login {email, password}
   └─ Backend: bcrypt.compare(password, user.password_hash)
   └─ If match: Return JWT token
   └─ If no match: Return 401 Unauthorized (CRITICAL BUG FIX APPLIED)

⚠️ **IMPORTANT**: Password must be set AFTER email delivery succeeds
   └─ Prevents 401 errors if email fails
   └─ See invitationController.js lines 7-127
```

---


## 📚 Core Features & Components (Detailed)

### **🔴 Recruiter Features**

#### 1. **Job Management**
- Post job openings with description, location, salary range
- View all jobs
- Delete outdated jobs
- Track applications per job

#### 2. **Assessment Creation & Management**
- Create custom assessments (template + questions)
- 3-round structure: Technical (MCQ) → Coding → Communication
- Set time limits & passing scores
- Duplicate existing assessments
- Assign to candidates via email invitations
- View submissions & scores

#### 3. **Candidate Invitations**
- Send bulk assessment invites (CSV import, future feature)
- Generates temporary password
- Sends email with login link & credentials
- Automatic retry if delivery fails
- Track delivery status

#### 4. **Analytics & Reporting**
- Dashboard KPIs: applications, pass rate, avg score
- Pie charts: Pipeline stages (applied → shortlisted → interview → offer)
- Bar charts: Score distribution per assessment
- Filter by job, time period, assessment type
- Export reports (PDF, CSV)

#### 5. **Resume Analyzer**
- Upload PDF resume
- Extract text & metadata
- Calculate ATS score (keyword matching)
- Highlight skills & experience
- Compare with job requirements

#### 6. **Question Bank**
- Browse technical, coding, communication questions
- Filter by category & difficulty
- Edit & update questions
- AI-powered question generation (ChatGPT)
- Save generated questions to bank

#### 7. **Interview Management**
- Schedule interviews with candidates
- Send calendar invites
- Reschedule or cancel
- Record interview notes & ratings
- Generate interview reports

#### 8. **Pipeline Management**
- Update candidate stage (applied → shortlisted → interview → offer → rejected)
- View pipeline overview (counts per stage)
- Bulk edit stages
- Add notes to candidates

#### 9. **BCG Applicants Scraper**
- Fetch BCG consultant applicants
- Filter by profile, location, experience
- Auto-import as candidates
- Match with open roles

### **🟢 Candidate Features**

#### 1. **Assessment Execution**
- **Technical Round (MCQ)**: 40 multiple-choice questions, 60-minute timer
- **Coding Round**: 5-10 algorithms, Monaco editor, test cases
- **Communication Round**: 3-5 video prompts, 30-60 sec per response

#### 2. **Assessment Instructions & Setup**
- Pre-exam checklist (camera, mic, browser)
- Rules & guidelines
- Fullscreen enforcement
- Camera/mic test

#### 3. **Proctoring & Security**
- Fullscreen lock (cannot minimize/alt-tab)
- Camera monitoring (video recording)
- Audio recording during communication round
- Tab switch detection → 3 warnings → auto-submit
- Timestamp all submissions

#### 4. **Code Editor with Test Cases**
- Monaco editor with syntax highlighting
- Multiple languages: Python, JavaScript, Java, C++
- Run code against test cases locally
- See test results before submission
- Auto-save every 10 seconds

#### 5. **Results & Feedback**
- View immediate score after submission
- See breakdown: Score per round, pass/fail, feedback
- Compare with peer performance (optional)
- Download certificate (if passed)

#### 6. **Resume Upload & Analysis**
- Upload PDF resume
- ATS scoring
- See strengths & gaps


## 📊 File Structure Deep Dive

---

## 🎯 Frontend Architecture

### **Component Hierarchy**

```
App.jsx (Router)
├─ /
│  ├─ Hero.jsx (Landing page)
│  └─ Navbar.jsx
│
├─ /login.html → AppLogin.jsx (Recruiter login)
│
├─ /recruiter.html → AppRecruiter.jsx
│  ├─ RecruiterSidebar.jsx (Navigation)
│  └─ Routes
│     ├─ /recruiter/dashboard → RecruiterDashboard.jsx
│     ├─ /recruiter/jobs → JobSearch.jsx
│     ├─ /recruiter/assessments → AssessmentCenter.jsx
│     ├─ /recruiter/invitations → InvitationsCenter.jsx
│     ├─ /recruiter/results → AssessmentResultsView.jsx
│     ├─ /recruiter/analytics → AnalyticsDashboard.jsx
│     ├─ /recruiter/applications → ApplicationTracker.jsx
│     ├─ /recruiter/bcg → BcgApplicants.jsx
│     ├─ /recruiter/interviews → HRInterviews.jsx
│     ├─ /recruiter/pipeline → PipelineOverview.jsx
│     └─ /recruiter/settings → SettingsCenter.jsx
│
├─ /candidate-login.html → AppCandidateLogin.jsx
│
└─ /candidate/* → AppCandidate.jsx (with ProtectedCandidateRoute)
   └─ Routes
      ├─ /candidate/dashboard → CandidateDashboard.jsx
      ├─ /candidate/assessment/:id/instructions → AssessmentInstructions.jsx
      ├─ /candidate/assessment → MCQAssessment.jsx
      ├─ /candidate/coding → CodingAssessment.jsx
      ├─ /candidate/communication → CommunicationAssessment.jsx
      ├─ /candidate/result → AssessmentResult.jsx
      └─ /candidate/complete → Completion page
```

### **State Management**

- **Local State**: useState for component-level state (form inputs, modals)
- **Global Context**: Could add for user data & theme
- **LocalStorage**: Persist answers during assessment (for crash recovery)
- **Cookies**: JWT token storage (HttpOnly for security)

### **Styling Architecture**

```
styles/
├─ variables.css         # CSS custom properties (--primary-color, etc)
├─ main.css              # Global resets & layout
├─ components.css        # Component styles (buttons, inputs, cards)
└─ animations.css        # Keyframe animations & transitions
```

**CSS Variable Usage:**
```css
:root {
  --primary: #6366f1;
  --success: #10b981;
  --danger: #ef4444;
  --spacing-sm: 0.5rem;
  --spacing-md: 1rem;
  --border-radius: 0.375rem;
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.05);
}
```

### **API Integration** (`utils/api.js`)

```javascript
export async function apiCall(endpoint, method = 'GET', data = null) {
  const options = {
    method,
    headers: {'Content-Type': 'application/json'},
    credentials: 'include'  // Send cookies
  };
  
  if (data) options.body = JSON.stringify(data);
  
  const response = await fetch(`http://localhost:5000/api${endpoint}`, options);
  
  if (response.status === 401) {
    // Try refresh token
    await refreshToken();
    // Retry request
  }
  
  return response.json();
}
```

---


## ⚙️ Backend Architecture

### **Middleware Stack** (Express)

```javascript
// Applied in order:
app.use(helmet());                    // Security headers
app.use(cors());                      // CORS
app.use(cookieParser());              // Parse cookies
app.use(express.json());              // Parse JSON body
app.use(express.static('dist'));      // Serve frontend

// Auth middleware (on protected routes only)
app.post('/api/assessments', authenticateToken, requireRecruiter, handler);
```

### **Request Lifecycle**

```
1. Incoming HTTP Request
   ↓
2. Helmet middleware (security headers)
   ↓
3. CORS middleware (check origin)
   ↓
4. Cookie parser (extract JWT from cookies)
   ↓
5. express.json() middleware (parse body)
   ↓
6. Route matching (GET /api/jobs → jobController.getJobs)
   ↓
7. Auth middleware (if route protected)
   ├─ Check JWT in cookies or Authorization header
   ├─ Verify signature & expiry
   ├─ Attach req.user = {id, email, role, name}
   └─ If invalid: Return 401
   ↓
8. Role check middleware (if needed)
   ├─ Check req.user.role === 'recruiter'
   └─ If not: Return 403
   ↓
9. Controller handler
   ├─ Parse request data
   ├─ Query database
   ├─ Execute business logic
   └─ Return response
   ↓
10. Response sent to client
```

### **File Upload Flow** (Multer)

```
1. Client sends: POST /api/resumes/analyze FormData {resume: File}
   ↓
2. Multer middleware intercepts
   ├─ Save file to uploads/ directory
   ├─ Attach file metadata to req.file
   └─ Pass to controller
   ↓
3. Controller receives: req.file = {
     filename: "1704067200000-resume.pdf",
     path: "/app/uploads/...",
     mimetype: "application/pdf",
     size: 245000
   }
   ↓
4. Read file → Parse PDF → Extract text
   ↓
5. Analyze: Keywords, skills, ATS score
   ↓
6. Return: {ats_score, skills, experience, ...}
   ↓
7. Delete temp file (optional)
```

---


Email logs show: {status: "failed", error: "..."}
```

**Root Causes & Solutions:**

| Provider | Common Issue | Fix |
|----------|---------|-----|
| **Gmail SMTP** | "Less secure app access" disabled | Use App Password (2FA) not regular password |
| **Gmail SMTP** | "Invalid SMTP credentials" | Verify SMTP_USER & SMTP_PASS in .env |
| **Resend API** | Domain not verified | Use onboarding@resend.dev for testing |
| **Resend API** | Missing API key | Generate key in Resend dashboard |
| **Ethereal** | (Test emails only) | Check code is not using test account in production |

**Debug Steps:**

```bash
# 1. Check .env SMTP settings
cat .env | grep SMTP

# 2. Check email_logs.json for error messages
cat server/data/email_logs.json | jq '.[].error' | tail -5

# 3. Check backend logs for service errors
# Look for: "[ERROR]" or "ECONNREFUSED" in terminal

# 4. Test Gmail SMTP directly
# Use an online tool like: https://mailtrap.io/
# Test credentials: same SMTP_USER & SMTP_PASS

# 5. Resend: Verify API key
# Go to https://resend.com/api-keys
# Copy key into .env RESEND_API_KEY
```

**Prevention:**
- Use Gmail App Password (recommended)
- Enable Resend verified domain
- Check logs IMMEDIATELY after sending invites
- Keep email service running (startEmailRetryWorker)

---

### **Problem 3: Assessment Won't Load / Expires Immediately**

**Symptoms:**
```
Candidate clicks assessment link
403 Forbidden: "Assessment expired or completed"
```

**Root Causes & Solutions:**

```javascript
// Check in candidateController.js getAssessment()

// Issue 1: Assessment has completion_date set
if (user.assessment_completed_at) {
  return res.status(403).json({message: 'Assessment already completed'});
}

// Issue 2: Assessment time expired
const now = Date.now();
const expiresAt = new Date(assessment.expires_at).getTime();
if (now > expiresAt) {
  return res.status(403).json({message: 'Assessment expired'});
}

// Fix: Update expires_at in assessments.json to future date
```

**Debug Steps:**

```bash
# 1. Check assessment expiry in assessments.json
cat server/data/assessments.json | jq '.[] | {id, expires_at}'

# 2. Check candidate status in users.json
cat server/data/users.json | grep -A 5 vpurushotham214@gmail.com
# Look for: assessment_completed_at, assessment_status

# 3. Check assessment_attempts.json
cat server/data/assessment_attempts.json | jq '.[] | select(.candidate_id == "candidate_id")'

# 4. Update expiry date (if expired)
# Edit assessments.json: change expires_at to future date
# Format: "2025-12-31T23:59:59Z"
```

**Prevention:**
- Set expires_at to 30 days in future when creating assessment
- Allow candidates to retake if needed (remove assessment_completed_at)
- Check assessment_attempts.json before marking complete

---

### **Problem 4: 500 Internal Server Error**

**Symptoms:**

      Headers: {Authorization: "Bearer <accessToken>"}
      └─ Middleware (auth.js) verifies token signature & expiry
      └─ If valid: req.user = {id, email, role, name}
      └─ If expired: Return 401 "Session expired"

4. TOKEN REFRESH (When accessToken expires)
   └─ POST /api/auth/refresh (with refreshToken in cookie)
      Response: {token: "new JWT"} (15-min expiry)

5. LOGOUT
   └─ POST /api/auth/logout
      └─ Clear cookies & localStorage
```

### **Role-Based Access Control (RBAC)**

#### **Recruiter Role** (`role: 'recruiter'`)

**Permissions:**
- Create, read, update, delete jobs
- Create & manage assessments
- Assign assessments to candidates
- View all candidate results & analytics
- Generate AI questions
- Manage communication rounds
- Schedule & reschedule interviews
- Update hiring pipeline stages

**Middleware Protection:**
```javascript
app.post('/api/assessments', authenticateToken, requireRecruiter, controller)
  // ↑ Both middleware must pass
```

#### **Candidate Role** (`role: 'candidate'`)

**Permissions:**
- Apply for jobs
- Take assigned assessments
- View assessment results
- Schedule communication rounds
- Upload resumes

**NO Access To:**
- Job creation
- Assessment management
- Viewing other candidates' results
- Pipeline management

### **Candidate Login with Temp Password** (Special Case)

Candidates don't have accounts until invited. The flow:

```
1. Recruiter sends assessment invitation
   └─ POST /api/invitations/send {candidate_email, assessment_id}
   └─ Controller generates: tempPassword = crypto.randomBytes(6).toString('base64url')
   └─ Hash with bcrypt (12 salt rounds)
   └─ Store hash in users.json under new candidate account
   └─ Send email with tempPassword + login link

2. Candidate receives email
   └─ Email contains: "Your login password is: dTook4Xz"

3. Candidate clicks link → /candidate-login.html
   └─ Enters email & password from email
   └─ POST /api/candidate/login {email, password}
   └─ Backend: bcrypt.compare(password, user.password_hash)
   └─ If match: Return JWT token
   └─ If no match: Return 401 Unauthorized (CRITICAL BUG FIX APPLIED)

⚠️ **IMPORTANT**: Password must be set AFTER email delivery succeeds
   └─ Prevents 401 errors if email fails
   └─ See invitationController.js lines 7-127
```

---

## 🔄 Key Workflows

### **Workflow 1: Recruiter Posts Job → Candidate Applies**

```
RECRUITER SIDE:
├─ POST /api/jobs {title, description, salary_range, skills}
│  └─ Backend: Create job in jobs.json
│  └─ Return: {id, created_at, ...}
│
└─ Result: Job visible on /jobs page

CANDIDATE SIDE:
├─ GET /api/jobs (no auth needed)
│  └─ Display all jobs
│
└─ Click "Apply" (creates assessment assignment)
   └─ Job id → Assessment id mapping handled by recruiter
```

### **Workflow 2: Recruiter Creates Assessment → Invites Candidate**

```
STEP 1: CREATE ASSESSMENT (Recruiter)
├─ POST /api/assessments {title, description, rounds}
│  └─ rounds: {
│       technical: [question_ids],
│       coding: [question_ids],
│       communication: [prompts]
│     }
│
└─ Backend: Save to assessments.json

STEP 2: INVITE CANDIDATE (Recruiter)
├─ POST /api/invitations/send {candidate_email, assessment_id}
│  └─ Backend:
│     a. Generate tempPassword
│     b. Create/update user in users.json with hashed password
│     c. Send email with password & login link
│     d. Return tempPassword for verification
│
└─ Candidate receives email with password

STEP 3: CANDIDATE TAKES ASSESSMENT
├─ Click email link → /candidate-login.html
├─ POST /api/candidate/login {email, password}
│  └─ JWT token returned
│
├─ GET /api/candidate/assessment
│  └─ Fetch questions & timer
│
├─ POST /api/assessments/submit-technical (MCQ answers)
├─ POST /api/assessments/submit-coding (code solutions)
├─ POST /api/communication/submit (video interview)
│
└─ GET /api/candidate/result
   └─ View final score & feedback

STEP 4: RECRUITER REVIEWS (Recruiter)
├─ GET /api/assessments/:id/submissions
│  └─ View all candidate results
│
├─ Analyze: Score breakdown, test case passes, communication feedback
│
└─ PUT /api/pipeline/:candidateId/stage {stage: 'shortlisted'}
   └─ Update hiring pipeline
```

### **Workflow 3: Email Delivery with Automatic Retries**


```
STEP 1: SEND EMAIL
├─ invitationController → emailService.sendEmail()
│  └─ Queue email to email_logs.json {to, subject, body, status: 'pending'}
│
└─ Execute delivery: executeEmailSend()
   ├─ Try SMTP (Gmail)
   ├─ If fails: Try Resend API
   └─ If fails: Try Ethereal (test only)

STEP 2: AUTOMATIC RETRY (emailService background worker)
├─ startEmailRetryWorker() runs every 30 seconds
│
├─ Finds emails with status: 'pending' / 'failed'
│
├─ Retry logic:
│  ├─ 1st attempt: Immediate
│  ├─ 2nd attempt: After 5 minutes (if 1st failed)
│  ├─ 3rd attempt: After 15 minutes
│  └─ 4th attempt: After 1 hour
│
└─ Mark as 'delivered' or 'failed' after all attempts

IMPORTANT:
  └─ Password hash is ONLY updated AFTER email delivery succeeds
     └─ Prevents candidate login with wrong password
```

### **Workflow 4: Proctoring & Assessment Security**

```
INITIATE ASSESSMENT:
├─ Candidate enters fullscreen mode
├─ Camera & microphone required
└─ Browser lock activated

DURING ASSESSMENT:
├─ Detect tab switch → Warning #1
├─ Detect fullscreen exit → Warning #2
├─ Detect window blur → Warning #3
│  └─ If 3 warnings → Auto-submit assessment
│
├─ Timer counts down
│  └─ If time expires → Auto-submit
│
└─ Violations logged: POST /api/candidate/log-warning
   └─ Logged to assessment_attempts.json

AFTER ASSESSMENT:
├─ Submission recorded with timestamp
├─ Cannot retake (unless recruiter allows)
└─ Results immediately available
```

---

## 🔒 Security Features

### **1. Password Security**
| Feature | Implementation | Details |
|---------|---|---|
| **Hashing** | bcryptjs | 12 salt rounds (CPU-intensive) |
| **Temp Passwords** | crypto.randomBytes | Base64URL encoded, sent via email |
| **No Plaintext** | All stored hashed | DB can be safely committed |
| **Password Reset** | Email token | Temporary reset link with expiry |

### **2. Authentication & Session**
| Feature | Implementation | Details |
|---------|---|---|
| **JWT Tokens** | jsonwebtoken | Signed, 15-min expiry |
| **Refresh Tokens** | jsonwebtoken | 7-day expiry, stored in HttpOnly cookie |
| **HttpOnly Cookies** | Express cookie-parser | Prevents XSS token theft |
| **CORS** | express-cors | Only allow localhost:5173 & :5176 |
| **Rate Limiting** | express-rate-limit | 20 reqs/15min on login |

### **3. HTTP Security Headers**
| Header | Via Helmet | Purpose |

## 🔄 Key Workflows

### **Workflow 1: Recruiter Posts Job → Candidate Applies**

```
RECRUITER SIDE:
├─ POST /api/jobs {title, description, salary_range, skills}
│  └─ Backend: Create job in jobs.json
│  └─ Return: {id, created_at, ...}
│
└─ Result: Job visible on /jobs page

CANDIDATE SIDE:
├─ GET /api/jobs (no auth needed)
│  └─ Display all jobs
│
└─ Click "Apply" (creates assessment assignment)
   └─ Job id → Assessment id mapping handled by recruiter
```

### **Workflow 2: Recruiter Creates Assessment → Invites Candidate**

```
STEP 1: CREATE ASSESSMENT (Recruiter)
├─ POST /api/assessments {title, description, rounds}
│  └─ rounds: {
│       technical: [question_ids],
│       coding: [question_ids],
│       communication: [prompts]
│     }
│
└─ Backend: Save to assessments.json

STEP 2: INVITE CANDIDATE (Recruiter)
├─ POST /api/invitations/send {candidate_email, assessment_id}
│  └─ Backend:
│     a. Generate tempPassword
│     b. Create/update user in users.json with hashed password
│     c. Send email with password & login link
│     d. Return tempPassword for verification
│
└─ Candidate receives email with password

STEP 3: CANDIDATE TAKES ASSESSMENT
├─ Click email link → /candidate-login.html
├─ POST /api/candidate/login {email, password}
│  └─ JWT token returned
│
├─ GET /api/candidate/assessment
│  └─ Fetch questions & timer
│
├─ POST /api/assessments/submit-technical (MCQ answers)
├─ POST /api/assessments/submit-coding (code solutions)
├─ POST /api/communication/submit (video interview)
│
└─ GET /api/candidate/result
   └─ View final score & feedback

STEP 4: RECRUITER REVIEWS (Recruiter)
├─ GET /api/assessments/:id/submissions
│  └─ View all candidate results
│
├─ Analyze: Score breakdown, test case passes, communication feedback
│
└─ PUT /api/pipeline/:candidateId/stage {stage: 'shortlisted'}
   └─ Update hiring pipeline
```

### **Workflow 3: Email Delivery with Automatic Retries**

```
STEP 1: SEND EMAIL
├─ invitationController → emailService.sendEmail()
│  └─ Queue email to email_logs.json {to, subject, body, status: 'pending'}
│
└─ Execute delivery: executeEmailSend()
   ├─ Try SMTP (Gmail)
   ├─ If fails: Try Resend API
   └─ If fails: Try Ethereal (test only)

STEP 2: AUTOMATIC RETRY (emailService background worker)
├─ startEmailRetryWorker() runs every 30 seconds
│
├─ Finds emails with status: 'pending' / 'failed'
│
├─ Retry logic:
│  ├─ 1st attempt: Immediate
│  ├─ 2nd attempt: After 5 minutes (if 1st failed)
│  ├─ 3rd attempt: After 15 minutes
│  └─ 4th attempt: After 1 hour
│
└─ Mark as 'delivered' or 'failed' after all attempts

IMPORTANT:
  └─ Password hash is ONLY updated AFTER email delivery succeeds
     └─ Prevents candidate login with wrong password
```

### **Workflow 4: Proctoring & Assessment Security**

```
INITIATE ASSESSMENT:
├─ Candidate enters fullscreen mode
├─ Camera & microphone required
└─ Browser lock activated

DURING ASSESSMENT:
├─ Detect tab switch → Warning #1
├─ Detect fullscreen exit → Warning #2
├─ Detect window blur → Warning #3
│  └─ If 3 warnings → Auto-submit assessment
│
├─ Timer counts down
│  └─ If time expires → Auto-submit
│
└─ Violations logged: POST /api/candidate/log-warning
   └─ Logged to assessment_attempts.json

AFTER ASSESSMENT:
├─ Submission recorded with timestamp
├─ Cannot retake (unless recruiter allows)
└─ Results immediately available
```

---


## 🔄 Key Workflows

### **Workflow 1: Candidate Invitation & Login**

```
1. Recruiter clicks "Invite Candidate"
  └─> RecruiterDashboard.jsx::openInviteModal()

2. Recruiter fills form & clicks Send
  └─> Frontend calls POST /api/invitations/send

3. Backend: invitationController.js::sendInvitation()
  ├─> Generate temp password: crypto.randomBytes(6).toString('base64url')
  ├─> Hash password: bcrypt.hash(tempPassword, 12)
  ├─> INSERT user if new, UPDATE if exists
  ├─> Call emailService.sendAssessmentInvite() or sendCommunicationInvite()
  │  └─> Email includes: login link + email + password
  ├─> Log email in email_logs.json
  ├─> UPDATE user.password_hash ONLY IF email succeeds
  └─> Return success with tempPassword to frontend

4. Candidate receives invitation email
  └─> Clicks link → candidate-login.html

5. Candidate enters credentials
  └─> Email: vpurushotham214@gmail.com
  └─> Password: dTook4Xz

6. Frontend submits to POST /api/candidate/login

7. Backend: candidateController.js::login()
  ├─> Normalize email & password
  ├─> Query users table: SELECT * FROM users WHERE email = ?
  ├─> Get user record
  ├─> Check password expiry & completion status
  ├─> Compare submitted password with stored hash: bcrypt.compare()
  ├─> If valid:
  │  ├─> Generate JWT tokens (access + refresh)
  │  ├─> Set secure HTTP-only cookies
  │  └─> Return user object
  └─> If invalid: Return 401 Unauthorized

8. Candidate logged in
  └─> Redirected to candidate/instructions
```

### **Workflow 2: Assessment Submission**

```
1. Candidate clicks "Start Assessment"
  └─> Component: TechnicalAssessment.jsx

2. Assessment loads questions
  └─> GET /api/assessments/:id with questions

3. Candidate answers questions (MCQ)
  ├─> Selection stored in state: answers[questionId] = selectedOption
  ├─> Timer runs (90 minutes total)
  └─> Focus enforcement (proctoring)

4. Candidate clicks "Submit"
  └─> POST /api/assessments/:id/submit

5. Backend: assessmentController.js::submitAssessment()
  ├─> Receive answers object
  ├─> Compare with answer_key
  ├─> Calculate score: (correctCount / totalQuestions) * 100
  ├─> INSERT result into technical_results.json:
  │  {
  │    "candidate_id": 5,
  │    "assessment_id": 1,
  │    "answers": {...},
  │    "score": 85,
  │    "status": "completed"
  │  }
  ├─> UPDATE user: assessment_status = "completed"
  ├─> Create notification for recruiter
  └─> Return score & feedback

6. Candidate sees results
  └─> AssessmentResultsView.jsx displays score + analysis
```

### **Workflow 3: Resume Analysis**

```
1. Candidate uploads resume (PDF)
  └─> ResumeAnalyzer.jsx::uploadResume()

2. Frontend sends POST /api/resumes/analyze
  ├─> FormData with file
  └─> Multer middleware receives upload

3. Backend: resumeController.js::analyzeResume()
  ├─> Save file to /uploads/
  ├─> Use pdf-parse library: pdf.getDocument(filePath)
  ├─> Extract text from PDF
  ├─> Parse text for:
  │  ├─> Skills (regex matching known skills)
  │  ├─> Experience (parse job titles & dates)
  │  ├─> Education (detect degrees & institutions)
  │  └─> Contact info
  ├─> Calculate ATS score based on:
  │  ├─> Keyword matches (50%)
  │  ├─> Format quality (30%)
  │  ├─> Completeness (20%)
  ├─> INSERT into resumes.json:
  │  {
  │    "candidate_id": 5,
  │    "filename": "resume.pdf",
  │    "extracted_text": "...",
  │    "skills_found": ["Python", "React"],
  │    "ats_score": 82
  │  }
  └─> Return analysis to frontend

4. Recruiter sees analysis
  └─> Dashboard displays ATS score, skills, recommendations
```

### **Workflow 4: Email Delivery with Retries**

```
1. Email queued: emailService.js::sendEmail()
  ├─> INSERT into email_logs.json with status: "queued"
  ├─> Call executeEmailSend()
  └─> Return logId

2. Attempt delivery: executeEmailSend()
  ├─> Check env vars: SMTP_HOST, RESEND_API_KEY
  ├─> If SMTP available:
  │  └─> Use Nodemailer: transporter.sendMail()
  ├─> Else if Resend available:
  │  └─> POST to https://api.resend.com/emails
  ├─> Else (development):
  │  └─> Use Ethereal test account
  ├─> Update email_logs.json:
  │  ├─> success: status = "sent", provider_message_id = messageId
  │  └─> failure: status = "queued", error_message = error.message
  └─> Return { success, error }

3. Background retry worker: startEmailRetryWorker()
  ├─> Runs every 30 seconds
  ├─> Query email_logs.json for status = "queued"
  ├─> For each queued email:
  │  ├─> Check next_retry_at timestamp
  │  ├─> If time to retry:
  │  │  ├─> Call attemptResend()
  │  │  └─> Update retry_count
  │  └─> If 3 attempts exceeded:
  │     └─> Mark status = "failed"
  └─> Loop continues

4. Maximum retries (3):
  ├─> Attempt 1 (immediate)
  ├─> Attempt 2 (5 minutes later)
  ├─> Attempt 3 (15 minutes later)
  ├─> Attempt 4 (1 hour later)
  └─> Mark failed, requires manual investigation
```



## 🔒 Security Features

### **1. Password Security**
| Feature | Implementation | Details |
|---------|---|---|
| **Hashing** | bcryptjs | 12 salt rounds (CPU-intensive) |
| **Temp Passwords** | crypto.randomBytes | Base64URL encoded, sent via email |
| **No Plaintext** | All stored hashed | DB can be safely committed |
| **Password Reset** | Email token | Temporary reset link with expiry |

### **2. Authentication & Session**
| Feature | Implementation | Details |
|---------|---|---|
| **JWT Tokens** | jsonwebtoken | Signed, 15-min expiry |
| **Refresh Tokens** | jsonwebtoken | 7-day expiry, stored in HttpOnly cookie |
| **HttpOnly Cookies** | Express cookie-parser | Prevents XSS token theft |
| **CORS** | express-cors | Only allow localhost:5173 & :5176 |
| **Rate Limiting** | express-rate-limit | 20 reqs/15min on login |

### **3. HTTP Security Headers**
| Header | Via Helmet | Purpose |
|--------|---|---|
| **Strict-Transport-Security** | helmet() | Force HTTPS |
| **Content-Security-Policy** | helmet() | XSS prevention |
| **X-Content-Type-Options** | helmet() | Block MIME sniffing |
| **X-Frame-Options** | helmet() | Prevent clickjacking |
| **X-XSS-Protection** | helmet() | Legacy XSS filter |

### **4. Input Validation**
```javascript
// Email validation
if (!email || !email.match(/^[^@]+@[^@]+\.[^@]+$/)) {
  return res.status(400).json({message: 'Invalid email'});
}

// Password strength (recommended in controllers)
// - Minimum 8 characters
// - At least 1 uppercase, 1 lowercase, 1 number

// Assessment submission validation
// - Check candidateId matches JWT
// - Check assessment not expired
// - Check submission timestamp
```

### **5. Data Privacy**
- All user data stored in JSON (not encrypted at rest for dev)
- In production: Encrypt sensitive fields or use managed DB
- Email logs don't store plaintext passwords
- Assessment results tied to user ID (no IDOR vulnerabilities if ID checking proper)

---


## 📊 Performance & Optimization

### **Frontend Performance**

| Metric | Target | How to Measure |
|--------|--------|---|
| **First Contentful Paint (FCP)** | < 1.5s | Chrome DevTools → Lighthouse |
| **Largest Contentful Paint (LCP)** | < 2.5s | Chrome DevTools → Lighthouse |
| **Cumulative Layout Shift (CLS)** | < 0.1 | Chrome DevTools → Lighthouse |
| **Time to Interactive (TTI)** | < 3s | Lighthouse report |

**Optimization Tips:**
- Code split React components (lazy loading)
- Compress images (WebP format)
- Minimize Monaco Editor bundle (it's large)
- Use Vite's tree-shaking (--minify esbuild)

### **Backend Performance**

| Operation | Current | Target | Solution |
|-----------|---------|--------|----------|
| GET /jobs | ~10ms | < 50ms | Add indexing (if MongoDB) |
| POST /login | ~50ms | < 100ms | Cache password verification |
| POST /assessments/submit | ~100ms | < 200ms | Async scoring |
| Email delivery | ~5s | < 30s | Async queue system |

### **Database Optimization (When Migrating to MongoDB)**

```javascript
// Index frequently queried fields
db.collection('users').createIndex({email: 1});
db.collection('assessments').createIndex({created_by: 1});
db.collection('results').createIndex({candidate_id: 1, assessment_id: 1});

// Compound index for common queries
db.collection('results').createIndex({assessment_id: 1, created_at: -1});
```

---


## 🚀 Running the Application

### **Development Mode** (Recommended for local development)

```bash
npm run dev

# This runs:
# 1. Frontend: Vite dev server on http://localhost:5173
# 2. Backend: Express server on http://localhost:5000
# Both with hot module reloading
```

**Check logs for:**
```
[SERVER] GET /api/jobs - Status: 200
[SERVER] POST /api/candidate/login - Status: 200
```

### **Production Build**

```bash
# Build frontend
npm run build
# Generates: dist/ folder with optimized React bundle

# Start backend (production)
NODE_ENV=production node server/index.js
# Runs on port 5000 (serves dist/ as static files)
```

### **Accessing the Application**

| Role | URL | Purpose |
|------|-----|---------|
| **Recruiter** | http://localhost:5173/login.html | Login & dashboard |
| **Candidate** | http://localhost:5173/candidate-login.html | Login & assessment |
| **API Docs** | http://localhost:5000/api | REST endpoints (see above table) |
| **Landing** | http://localhost:5173 | Home page (Hero.jsx) |

### **Test Credentials** (from users.json)

```
# Recruiter Account
Email: sarah@hireai.com
Password: (check your users.json - set one in .env)

# Candidate Account (Example)
Email: vpurushotham214@gmail.com
Password: dTook4Xz  (temp password from email)

# Note: Create test users by:
# Option 1: POST /api/auth/register (recruiter signup)
# Option 2: POST /api/invitations/send (candidate via email)
# Option 3: Manually add to users.json + hash password
```

### **Common Commands**

```bash
# Development
npm run dev                  # Start frontend + backend
npm run dev:frontend         # Vite dev server only
npm run dev:backend          # Express server only

# Building
npm run build                # Production build
npm run preview              # Preview production build locally

# Testing
npm run test                 # Run tests with Vitest
npm run test:watch           # Watch mode
npm run test:ui              # Vitest UI dashboard

# Linting
npm run lint                 # Run ESLint
npm run lint:fix             # Auto-fix issues

# Database
# (No migrations needed - JSON files)
# To reset: git checkout server/data/
# To backup: cp -r server/data server/data.backup
```

### **Troubleshooting Startup**

| Issue | Solution |
|-------|----------|
| Port 5000 already in use | `lsof -i :5000` then kill process OR change PORT in .env |
| Port 5173 already in use | Vite auto-increments to 5174 |
| Module not found | `npm install` then restart |
| Email not sending | Check .env SMTP credentials, check email_logs.json for errors |
| Assessment 401 error | Check users.json password_hash matches (see Troubleshooting section below) |

---


## 🧪 Testing

### **Unit Testing** (Vitest)

```bash
npm run test                   # Run once
npm run test:watch             # Watch mode
npm run test:ui                # Interactive dashboard
```

### **Test Examples**

```javascript
// tests/api.test.js (using Supertest)

import request from 'supertest';
import app from '../server/index.js';

describe('Authentication', () => {
  it('should login recruiter with valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'sarah@hireai.com',
        password: 'password123'
      });
    
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.role).toBe('recruiter');
  });

  it('should return 401 for invalid password', async () => {
    const res = await request(app)
      .post('/api/candidate/login')
      .send({
        email: 'vpurushotham214@gmail.com',
        password: 'wrongpassword'
      });
    
    expect(res.status).toBe(401);
  });
});

describe('Assessments', () => {
  it('should create assessment', async () => {
    const token = 'your-jwt-token';
    const res = await request(app)
      .post('/api/assessments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'React Developer Test',
        description: 'Test React skills',
        rounds: {
          technical: [1, 2, 3],
          coding: [4, 5],
          communication: ['Describe your approach to...']
        },
        time_limit: 120,
        passing_score: 60
      });
    
    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
  });
});
```

### **API Testing** (Postman / cURL)

```bash
# 1. Recruiter Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"sarah@hireai.com","password":"password123"}'
# Response: {"token":"jwt...", "user":{...}}

# 2. Get Jobs (no auth)
curl http://localhost:5000/api/jobs

# 3. Create Assessment (with token)
curl -X POST http://localhost:5000/api/assessments \
  -H "Authorization: Bearer jwt..." \
  -H "Content-Type: application/json" \
  -d '{...assessment data...}'

# 4. Send Invitation
curl -X POST http://localhost:5000/api/invitations/send \
  -H "Authorization: Bearer jwt..." \
  -d '{"candidate_email":"test@example.com","assessment_id":"1"}'
```

### **Manual Test Scenarios**

| Test Case | Steps | Expected Result |
|-----------|-------|-----------------|
| **Recruiter signup** | POST /auth/register → Check user created | ✓ New user in users.json |
| **Recruiter login** | POST /auth/login → Check token | ✓ JWT token returned |
| **Create job** | POST /jobs → Check jobs.json | ✓ Job listed with ID |
| **Create assessment** | POST /assessments → Check assessments.json | ✓ Assessment with rounds |
| **Invite candidate** | POST /invitations/send → Check email | ✓ Email in inbox + user created |
| **Candidate login** | POST /candidate/login → Check token | ✓ JWT returned (password must match) |
| **Take assessment** | GET /assessments/my-assessment → POST /submit | ✓ Results saved + scored |
| **View results** | GET /candidate/result | ✓ Score & breakdown shown |
| **Proctoring test** | Start assessment → Tab switch | ✓ Warning logged, violation counter +1 |
| **Rate limiting** | 21 POST /login requests in 15min | ✓ 21st returns 429 |

### **Integration Testing**

```bash
# Full user journey test
npm run test:integration

# Tests the entire flow:
# 1. Recruiter registers
# 2. Recruiter creates assessment
# 3. Recruiter invites candidate (via email)
# 4. Candidate logs in
# 5. Candidate takes assessment
# 6. Recruiter views results
# 7. Results are correct
```

---

## 🚢 Deployment


### **Option 1: Heroku (Recommended for prototyping)**

```bash
# 1. Install Heroku CLI
# https://devcenter.heroku.com/articles/heroku-cli

# 2. Login
heroku login

# 3. Create app
heroku create talent-ai-prod

# 4. Set environment variables
heroku config:set \
  JWT_SECRET=your-secret \
  SMTP_HOST=smtp.gmail.com \
  SMTP_USER=your-email@gmail.com \
  SMTP_PASS=your-app-password \
  OPENAI_API_KEY=sk-proj-... \
  NODE_ENV=production

# 5. Add Procfile
echo "web: node server/index.js" > Procfile

# 6. Deploy
git push heroku main

# 7. View logs
heroku logs --tail
```

### **Option 2: AWS (EC2 + RDS)**

```bash
# 1. Launch EC2 instance
# Type: t3.micro (1GB RAM, free tier eligible)
# AMI: Ubuntu 22.04
# Inbound: Port 80, 443, 22 (SSH)

# 2. SSH into instance
ssh -i key.pem ubuntu@ec2-instance-ip

# 3. Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 4. Clone repository
git clone https://github.com/your-repo/talent-ai.git
cd talent-ai

# 5. Install dependencies
npm install --production

# 6. Build frontend
npm run build

# 7. Create .env with production config
nano .env

# 8. Start with PM2 (process manager)
npm install -g pm2
pm2 start server/index.js --name talent-ai
pm2 startup
pm2 save

# 9. Setup Nginx (reverse proxy)
sudo apt-get install nginx
# Configure /etc/nginx/sites-enabled/default
# Proxy http://localhost:5000
```

### **Option 3: Docker (Containerized)**

```dockerfile
# Dockerfile
FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy source
COPY . .

# Build frontend
RUN npm run build

# Expose port
EXPOSE 5000

# Start server
CMD ["node", "server/index.js"]
```

```bash
# Build & run
docker build -t talent-ai:latest .
docker run -p 5000:5000 \
  -e JWT_SECRET=... \
  -e SMTP_HOST=... \
  talent-ai:latest
```

### **Option 4: Vercel (Frontend) + Server (Backend)**

```bash
# Deploy frontend to Vercel
npm run build
vercel --prod

# Deploy backend separately (Heroku / AWS)
# Update frontend API URL in utils/api.js
const API_URL = 'https://talent-ai-api.herokuapp.com/api';
```

### **Database Migration (JSON → MongoDB)**

When scaling beyond 100 concurrent users, migrate from JSON to MongoDB:

```bash
# 1. Install MongoDB driver
npm install mongodb

# 2. Update db.js to use MongoDB
# Replace file I/O with MongoDB driver

# 3. Data migration
# Export JSON to MongoDB Atlas (cloud)
# Or local MongoDB instance

# 4. Update .env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/talent-ai

# 5. Test thoroughly
npm run test

# 6. Deploy with new DB connection
```

### **Production Checklist**

- [ ] Environment variables set (all SMTP, API keys)
- [ ] JWT_SECRET changed from default
- [ ] NODE_ENV=production
- [ ] CORS origin updated to your domain
- [ ] HTTPS enabled (SSL certificate)
- [ ] Database backups automated
- [ ] Error logging configured (Sentry)
- [ ] Monitoring setup (New Relic)
- [ ] Rate limiting enabled
- [ ] Security headers verified (Helmet)
- [ ] Load testing completed (should handle 100+ concurrent users)
- [ ] Disaster recovery plan documented

### **Performance Optimization for Production**

```javascript
// 1. Enable compression
import compression from 'compression';
app.use(compression());

// 2. Cache static assets
app.use(express.static('dist', {maxAge: '1h'}));

// 3. Connection pooling (when using MongoDB)
const mongoClient = new MongoClient(uri, {maxPoolSize: 10});

// 4. Redis for session storage
import session from 'express-session';
import RedisStore from 'connect-redis';
app.use(session({
  store: new RedisStore({client}),
  secret: JWT_SECRET,
  resave: false,
  saveUninitialized: false
}));

// 5. Implement GraphQL batching (if using GraphQL)
// Reduce N+1 queries

// 6. CDN for static assets
// Upload dist/ to CloudFront / Cloudflare
```

---


## ⚠️ Troubleshooting

### **Problem 1: Candidate Login Returns 401 Unauthorized**

**Symptoms:**
```
POST /api/candidate/login
Request: {email: "vpurushotham214@gmail.com", password: "dTook4Xz"}
Response: {message: "Invalid email or password", statusCode: 401}
```

**Root Causes & Solutions:**

| Cause | Fix | Details |
|-------|-----|---------|
| **Password hash doesn't match** | Verify bcrypt hash in users.json | Use bcrypt hashing tool to hash your test password |
| **Email not sent successfully** | Check email_logs.json | If email delivery fails, password isn't stored |
| **Multiple invitations** | Check password_hash update time | Last invitation's failed email may have updated with wrong hash |
| **users.json corruption** | Restore from git | `git checkout server/data/users.json` |

**Debug Steps:**

```bash
# 1. Check user exists in users.json
cat server/data/users.json | grep vpurushotham214@gmail.com

# 2. Check password_hash field
# Should look like: "$2b$12$WiItlRJPAtgHX2bZzeJsw..."
# NOT like: "dTook4Xz" (plaintext would be a bug)

# 3. Check email logs for delivery failures
cat server/data/email_logs.json | tail -20

# 4. Verify bcrypt hash
# Online: https://bcrypt.online
# Compare: Hash of "dTook4Xz" should be "$2b$12$WiItlRJPAtgHX2bZzeJsw..."

# 5. Reset test user (if all else fails)
# Delete user from users.json and re-invite via /api/invitations/send
```

**Prevention:**
- Email must deliver BEFORE password is stored
- See invitationController.js lines 7-127 for proper order:
  1. Hash temp password
  2. Create user WITHOUT password_hash
  3. Send email
  4. IF email succeeds: Update password_hash
  5. IF email fails: Don't update password_hash

---

### **Problem 2: Email Not Delivering**

**Symptoms:**
```
Candidate receives no email after invitation sent
Email logs show: {status: "failed", error: "..."}
```

**Root Causes & Solutions:**

| Provider | Common Issue | Fix |
|----------|---------|-----|
| **Gmail SMTP** | "Less secure app access" disabled | Use App Password (2FA) not regular password |
| **Gmail SMTP** | "Invalid SMTP credentials" | Verify SMTP_USER & SMTP_PASS in .env |
| **Resend API** | Domain not verified | Use onboarding@resend.dev for testing |
| **Resend API** | Missing API key | Generate key in Resend dashboard |
| **Ethereal** | (Test emails only) | Check code is not using test account in production |

**Debug Steps:**

```bash
# 1. Check .env SMTP settings
cat .env | grep SMTP

# 2. Check email_logs.json for error messages
cat server/data/email_logs.json | jq '.[].error' | tail -5

# 3. Check backend logs for service errors
# Look for: "[ERROR]" or "ECONNREFUSED" in terminal

# 4. Test Gmail SMTP directly
# Use an online tool like: https://mailtrap.io/
# Test credentials: same SMTP_USER & SMTP_PASS

# 5. Resend: Verify API key
# Go to https://resend.com/api-keys
# Copy key into .env RESEND_API_KEY
```

**Prevention:**
- Use Gmail App Password (recommended)
- Enable Resend verified domain
- Check logs IMMEDIATELY after sending invites
- Keep email service running (startEmailRetryWorker)

---

### **Problem 3: Assessment Won't Load / Expires Immediately**

**Symptoms:**
```
Candidate clicks assessment link
403 Forbidden: "Assessment expired or completed"
```

**Root Causes & Solutions:**

```javascript
// Check in candidateController.js getAssessment()

// Issue 1: Assessment has completion_date set
if (user.assessment_completed_at) {
  return res.status(403).json({message: 'Assessment already completed'});
}

// Issue 2: Assessment time expired
const now = Date.now();
const expiresAt = new Date(assessment.expires_at).getTime();
if (now > expiresAt) {
  return res.status(403).json({message: 'Assessment expired'});
}

// Fix: Update expires_at in assessments.json to future date
```

**Debug Steps:**

```bash
# 1. Check assessment expiry in assessments.json
cat server/data/assessments.json | jq '.[] | {id, expires_at}'

# 2. Check candidate status in users.json
cat server/data/users.json | grep -A 5 vpurushotham214@gmail.com
# Look for: assessment_completed_at, assessment_status

# 3. Check assessment_attempts.json
cat server/data/assessment_attempts.json | jq '.[] | select(.candidate_id == "candidate_id")'

# 4. Update expiry date (if expired)
# Edit assessments.json: change expires_at to future date
# Format: "2025-12-31T23:59:59Z"
```

**Prevention:**
- Set expires_at to 30 days in future when creating assessment
- Allow candidates to retake if needed (remove assessment_completed_at)
- Check assessment_attempts.json before marking complete

---

### **Problem 4: 500 Internal Server Error**

**Symptoms:**
```
POST /api/candidate/login
Response: 500 Internal Server Error
```

**Debugging:**

```bash
# 1. Check terminal logs
# Should see: [SERVER] POST /api/candidate/login - Status: 500
# And error stack trace

# 2. Check database file corruption
npm run lint:db  # (if script exists) OR
cat server/data/users.json | jq . # Validates JSON

# 3. If JSON invalid: Restore from git
git checkout server/data/users.json

# 4. Check middleware order in server/index.js
# Ensure: cors → helmet → express.json → routes
```

**Common 500 Causes:**
- Invalid JSON in data files (typo, missing comma)
- Database driver bug (concurrent writes)
- Uncaught exception in controller
- Missing dependency (if newly installed)

---

### **Problem 5: Password Mismatch After Multiple Invitations**

**Scenario:**
```
Recruiter sends first invitation → Email fails
Recruiter sends second invitation → Email fails
Recruiter sends third invitation → Email succeeds
→ Candidate password doesn't match 3rd email
```

**Root Cause:**
```
Invitation 1: tempPassword_1 generated, email fails, password NOT stored ✓
Invitation 2: tempPassword_2 generated, email fails, password NOT stored ✓
Invitation 3: tempPassword_3 generated, email succeeds, password_3 stored
                   ↓
Recruiter uses old tempPassword from Invitation 1 → 401 ✗
```

**Solution:**

```bash
# The system is actually working correctly!
# Recruiter must use the LATEST temp password from email

# To verify:
1. Check email_logs.json for all invitations to this candidate
   cat server/data/email_logs.json | grep vpurushotham214@gmail.com

2. Find the LAST email with status: "delivered"

3. Use the temp password from that email
   (Note: Password is not logged, so send new invite with fresh temp password)

4. Send fresh invitation:
   POST /api/invitations/send {candidate_email, assessment_id}
   → This will generate a NEW temp password and send fresh email
```

**Prevention:**
- Only send ONE invitation per candidate per assessment
- If delivery fails, wait for retry worker (30-second retry loop)
- Check email_logs.json before sending duplicate invites

---

### **Problem 6: Vite Frontend Doesn't Hot Reload**

**Symptoms:**
```
Change file in src/ → Not reflected in browser
```

**Fix:**

```bash
# 1. Stop npm run dev (Ctrl+C)

# 2. Clear Vite cache
rm -rf node_modules/.vite

# 3. Restart
npm run dev

# 4. Check Vite is watching
# Terminal should show: "ready in XXms"
# And: "VITE v8.0.12 ready in ... ms"
```

---

### **Problem 7: Database Lock / Concurrent Write Errors**

**Symptoms:**
```
ENOENT: no such file or directory, open '.../users.json'
Error: EISDIR: illegal operation on a directory
```

**Cause:**
- Multiple requests writing simultaneously
- Partially written JSON file

**Fix:**

```bash
# 1. Restore from git
git checkout server/data/users.json

# 2. Implement file locking (if frequent)
# Install: npm install proper-lockfile
# Update db.js to use lockfile for writes

# 3. Or: Switch to MongoDB
# See Deployment section for migration guide
```

---

### **Quick Reference: Error Codes**

| Status | Meaning | Check |
|--------|---------|-------|
| **200** | Success | Check response body for data |
| **400** | Bad request | Verify request body & data types |
| **401** | Unauthorized | Check JWT token & password hash |
| **403** | Forbidden | Verify user role (recruiter required?) |
| **404** | Not found | Check resource ID & database file |
| **429** | Too many requests | Rate limited (20 per 15 min on login) |
| **500** | Server error | Check terminal logs & database files |


## 📝 Code Examples

### **Making API Calls from Frontend**
```javascript
// utils/api.js wrapper
const apiCall = async (endpoint, options = {}) => {
 const response = await fetch(
   `http://localhost:5000/api${endpoint}`,
   {
     ...options,
     headers: {
       'Content-Type': 'application/json',
       'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
       ...options.headers
     }
   }
 );
 if (!response.ok) throw new Error(response.statusText);
 return response.json();
};

// Usage
const result = await apiCall('/jobs', {
 method: 'GET'
});
```

### **Creating Protected Route**
```javascript
// Backend: authMiddleware checks JWT
import { verifyToken } from '../middleware/auth.js';

app.post('/api/assessments', verifyToken, (req, res) => {
 // Only authenticated users reach here
 const userId = req.user.id;
 // Handle request
});
```

### **Hashing Passwords**
```javascript
import bcrypt from 'bcryptjs';

// Registration: Hash password before storing
const passwordHash = await bcrypt.hash(password, 12);

// Login: Compare submitted password with hash
const isValid = await bcrypt.compare(submittedPassword, storedHash);
if (!isValid) return res.status(401).json({ message: 'Invalid credentials' });
```



## 📚 Additional Resources




## 📞 Support & Contact

For issues or questions:
1. Check this README's troubleshooting section
2. Review error messages in console/logs
3. Check email_logs.json for email delivery issues
4. Review server terminal output for backend errors
5. Open browser developer console (F12) for frontend errors



## 📄 License

This project is licensed under the MIT License. See LICENSE file for details.

---

**Last Updated**: 2025 | **Version**: 1.0.0 | **Status**: Production Ready
---

