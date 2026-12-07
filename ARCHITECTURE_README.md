# TalentAI Project Architecture

This document provides a comprehensive overview of the architecture for the TalentAI project, detailing the tech stack, server design, database structure, core modules, and the complete API surface.

## Tech Stack & Reasoning

### Frontend
*   **React (v19) & React DOM**: Chosen for building dynamic and interactive user interfaces using modern functional components and hooks.
*   **Vite (v8)**: Replaces Webpack/CRA to provide extremely fast Hot Module Replacement (HMR) and optimized build times.
*   **React Router DOM (v7)**: Handles client-side routing, enabling the Single Page Application (SPA) experience with distinct views for Recruiters and Candidates.
*   **Monaco Editor React**: Embeds a professional-grade code editor for coding assessments.
*   **Vanilla CSS**: Used for styling, keeping the dependencies lightweight while maintaining full control over the UI design system.
*   **Lucide React**: Provides a modern, crisp iconography set.

### Backend
*   **Node.js & Express (v5)**: A lightweight, non-blocking runtime and framework, ideal for handling I/O operations like file uploads, external API calls, and serving REST endpoints.
*   **OpenAI Whisper (via Fetch)**: Used for accurate audio transcription (speech-to-text) to evaluate candidate communication skills.
*   **Puppeteer & Cheerio**: Utilized for web scraping specific external candidates (e.g., BCG applicants).
*   **Nodemailer**: Handles transactional email delivery for candidate communication and notifications.

### Database
*   **Custom JSON Database Simulator**: The project utilizes a custom file-based database engine (`server/db.js`) instead of a traditional SQL/NoSQL engine. 
    *   **Why?**: This setup enables the application to run immediately without requiring developers to install MySQL or Postgres. It persists data in `.json` files within `server/data/`, parsing mock SQL queries to manipulate these files natively.

---

## Database Architecture

The data is physically stored in JSON files under `server/data/`, acting as "tables". The schema supports the following collections:

1.  **users**: Stores recruiter and candidate profiles, hashed passwords (bcrypt), and roles.
2.  **jobs**: Stores job postings created by recruiters.
3.  **resumes**: Stores metadata about parsed candidate resumes, including ATS scores and skills.
4.  **interviews**: Stores automated AI interview logs and calculated scoring.
5.  **assessments**: Stores assessment configurations (technical & coding).
6.  **technical_results / coding_results**: Stores candidate submissions for MCQ and programming questions.
7.  **communication_results**: Stores evaluations of candidate fluency and behavioral answers.
8.  **interview_schedules**: Stores booked calendar slots between recruiters and candidates.
9.  **notifications & email_logs**: Stores system alerts and records of sent transactional emails.

---

## Server & Modules Architecture

The application runs a monolithic server architecture natively running both the frontend bundler (Vite) and the backend Express server concurrently in the development environment.

### Frontend Modules (`src/`)
*   `AppLogin.jsx`: Handles authentication flows (Login, Register).
*   `AppRecruiter.jsx`: The dashboard module for Recruiters. Handles job creation, pipeline management, assessment creation, and viewing analytics.
*   `AppCandidate.jsx`: The dashboard module for Candidates. Handles taking assessments, scheduling interviews, and viewing statuses.
*   `components/`: Reusable UI elements (buttons, modals, layout wrappers).

### Backend Modules (`server/`)
*   **`index.js`**: The Express bootstrap file. Initializes middleware (CORS, Helmet, Multer), loads env variables, and mounts API routes.
*   **`db.js`**: The custom JSON SQL-like driver handling transactions and schema enforcement.
*   **Controllers** (`server/controllers/`):
    *   `authController.js`: JWT generation, login, registration.
    *   `jobController.js`: Job postings CRUD operations.
    *   `resumeController.js`: Handles PDF resume uploads and analysis.
    *   `interviewController.js`: Reports and analytics for interviews.
    *   `assessmentController.js`: Creating, updating, and evaluating coding/technical tests.
    *   `communicationController.js`: Evaluating candidate communication.
    *   `scheduleController.js`: Interview scheduling and booking.
    *   `pipelineController.js`: Managing candidates through the hiring funnel.
    *   `bcgController.js`: Dedicated scraper controller for fetching BCG candidates.
*   **Services** (`server/services/`):
    *   `emailService.js`: Email dispatch system with an automatic background retry worker.
    *   `notificationService.js`: Emits in-app notifications.
    *   `bcgScraper.js`: Scrapes applicant data using Puppeteer.
*   **Middleware** (`server/middleware/`):
    *   `auth.js`: Verifies JWT tokens and checks Role-Based Access Control (RBAC).

---

## Complete API Surface

### Authentication
*   `POST /api/auth/register` - Register a new user
*   `POST /api/auth/login` - Authenticate and receive JWT
*   `POST /api/auth/verify-email` - Verify email address
*   `POST /api/auth/google` - Google SSO Login
*   `POST /api/auth/refresh` - Refresh access token
*   `POST /api/auth/logout` - Logout user
*   `POST /api/auth/forgot-password` - Trigger password reset
*   `POST /api/auth/reset-password` - Perform password reset
*   `GET /api/auth/me` - Get current user profile

### Jobs
*   `GET /api/jobs` - List all jobs
*   `POST /api/jobs` - Create a job posting (Recruiter only)
*   `DELETE /api/jobs/:id` - Delete a job posting (Recruiter only)

### Resumes & Media
*   `POST /api/resumes/analyze` - Upload (via Multer) and analyze a resume PDF
*   `POST /api/transcribe` - Upload an audio file to be transcribed by OpenAI Whisper

### Interviews
*   `POST /api/interviews/report` - Generate an AI interview report
*   `GET /api/interviews/assessments` - Retrieve assessment data

### Assessments (Technical & Coding)
*   `GET /api/assessments` - List assessments
*   `POST /api/assessments` - Create an assessment
*   `GET /api/assessments/my-assessment` - Get the current candidate's assigned assessment
*   `GET /api/assessments/:id` - Get specific assessment
*   `PUT /api/assessments/:id` - Update assessment
*   `DELETE /api/assessments/:id` - Delete assessment
*   `POST /api/assessments/:id/duplicate` - Duplicate an existing assessment
*   `POST /api/assessments/:id/assign` - Assign to candidate
*   `GET /api/assessments/:id/submissions` - View candidate submissions
*   `POST /api/assessments/submit-technical` - Submit MCQ answers
*   `POST /api/assessments/submit-coding` - Submit coding challenge

### Communication
*   `POST /api/communication/invite` - Send communication interview invite
*   `POST /api/communication/submit` - Submit communication test answers
*   `GET /api/communication/results` - Get communication scores

### Scheduling
*   `GET /api/schedules` - Get all scheduled interviews
*   `GET /api/schedules/my-schedule` - Get candidate's schedule
*   `POST /api/schedules` - Book an interview
*   `PUT /api/schedules/:id` - Reschedule an interview
*   `DELETE /api/schedules/:id` - Cancel an interview

### Pipeline & Tracking
*   `GET /api/pipeline/overview` - Get pipeline metrics
*   `GET /api/pipeline/:candidateId` - Get a candidate's pipeline history
*   `PUT /api/pipeline/:candidateId/stage` - Move candidate to a different stage

### BCG Integration
*   `GET /api/candidates/bcg` - Fetch applicants via web scraper

### Communications & Notifications
*   `GET /api/notifications` - Get user notifications
*   `PUT /api/notifications/:id/read` - Mark notification as read
*   `GET /api/emails/logs` - Fetch email dispatch logs
*   `POST /api/emails/logs/:id/resend` - Resend failed email
*   `POST /api/test-email` - Send a test email
*   `POST /api/emails/webhook` - Webhook receiver for email delivery status (e.g. Resend)
