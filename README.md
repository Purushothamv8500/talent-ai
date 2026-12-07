# 🧠 TalentAI — AI-Powered Recruitment Platform

An end-to-end recruitment platform that automates the hiring funnel — from AI résumé screening and auto-generated assessments to proctored online exams, AI-evaluated interviews, and recruiter analytics.

<p align="left">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-Express_5-339933?logo=node.js&logoColor=white">
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-DB-4169E1?logo=postgresql&logoColor=white">
  <img alt="OpenAI" src="https://img.shields.io/badge/OpenAI-GPT_%2F_Whisper-412991?logo=openai&logoColor=white">
</p>

---

## ✨ Overview

TalentAI serves two audiences through dedicated portals:

- **Recruiters** post jobs, screen résumés with AI, auto-generate question banks, manage candidate pipelines, schedule interviews, and review analytics.
- **Candidates** apply to jobs, take proctored assessments (MCQ, coding, communication), attend AI mock interviews, and track their applications.

The platform wraps large language models around the entire hiring workflow so that repetitive, judgement-heavy steps — scoring résumés, writing questions, grading interviews — are handled automatically and consistently.

---

## 🚀 Key Features

### For Recruiters
- **AI Résumé Screening (ATS)** — ranks résumés against a job description and returns a 0–100 match score with reasoning.
- **Auto-Generated Question Banks** — produces structured technical, coding, and communication questions on demand.
- **Candidate Pipeline** — Kanban-style tracking of applicants across hiring stages.
- **Interview Scheduling & Invitations** — automated email invites with secure assessment login links.
- **Analytics Dashboard** — reports on funnel conversion, assessment results, and pipeline health.

### For Candidates
- **Proctored Assessment Center** — MCQ, coding, and communication rounds with a camera-based proctor.
- **In-Browser Code Editor** — Monaco-powered coding environment with syntax highlighting.
- **AI Mock Interviews** — records audio responses, transcribes them, and returns scored feedback.
- **Application Tracker** — real-time status of every application and assessment.

### AI & Automation
- **Résumé parsing** of uploaded PDFs via `pdf-parse`.
- **Speech-to-text** grading of spoken interview answers via OpenAI Whisper.
- **Interview evaluation** — LLM scores transcripts across communication, technical depth, and confidence.
- **Transactional email** with SMTP/Resend, including delivery-event webhooks.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router 7, Monaco Editor, Lucide Icons |
| **Backend** | Node.js, Express 5, Prisma ORM 7 |
| **Database** | PostgreSQL |
| **AI** | OpenAI Chat Completions (`gpt-3.5-turbo`, `gpt-4o-mini`), Whisper (`whisper-1`) |
| **Auth & Security** | JWT (access + refresh tokens), bcryptjs, Helmet, CORS, rate limiting, cookie-parser |
| **Email** | Nodemailer (SMTP), Resend API + webhooks |
| **File & Scraping** | Multer (uploads), pdf-parse, Puppeteer + Cheerio |

---

## 🏗️ Architecture

```
┌─────────────────────┐        REST / JSON        ┌──────────────────────┐
│   React Frontend    │  ───────────────────────► │   Express API        │
│  (Vite dev server)  │ ◄───────────────────────  │  controllers/        │
│                     │                           │  services/ (AI, mail)│
│  Recruiter portal   │                           │  middleware/ (auth)  │
│  Candidate portal   │                           └──────────┬───────────┘
└─────────────────────┘                                      │ Prisma ORM
                                                             ▼
                              ┌──────────────┐        ┌──────────────┐
                              │ OpenAI /     │        │ PostgreSQL   │
                              │ Whisper /    │        │ database     │
                              │ Email APIs   │        └──────────────┘
                              └──────────────┘
```

---

## ⚡ Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database
- An OpenAI API key (for AI features)

### 1. Clone & install
```bash
git clone https://github.com/Purushothamv8500/talent-ai.git
cd talent-ai
npm install
npm install --prefix backend
npm install --prefix frontend
```

### 2. Configure environment
Copy the example file and fill in your own values:
```bash
cp .env.example backend/.env
```
Required variables:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/talentai"
DIRECT_URL="postgresql://user:password@localhost:5432/talentai"
JWT_SECRET=your_jwt_secret_here
JWT_REFRESH_SECRET=your_jwt_refresh_secret_here
OPENAI_API_KEY=your_openai_key_here
PORT=5000
```

### 3. Set up the database
```bash
npm run prisma:generate
npm run prisma:migrate --prefix backend
```

### 4. Run the app
```bash
npm run dev
```
This starts the backend and frontend together (via `concurrently`). The frontend runs on Vite's dev server and the API on `http://localhost:5000`.

---

## 📜 Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Run backend + frontend concurrently |
| `npm run build` | Build the frontend for production |
| `npm run prisma:generate` | Generate the Prisma client |
| `npm run prisma:studio` | Open Prisma Studio (DB browser) |
| `npm test --prefix backend` | Run the backend test suite (Vitest) |

---

## 📁 Project Structure

```
talent-ai/
├── frontend/              # React + Vite SPA
│   └── src/
│       ├── components/    # Recruiter & candidate UI (dashboards, assessments…)
│       └── utils/         # API client
├── backend/               # Express API
│   ├── server/
│   │   ├── controllers/   # Route handlers (auth, jobs, interviews, assessments…)
│   │   ├── services/      # AI screening, question gen, email, scraping
│   │   └── middleware/    # JWT auth, rate limiting
│   ├── prisma/            # Schema & migrations
│   └── tests/             # Vitest API tests
└── package.json           # Workspace scripts
```

---

## 🔒 Security

- Passwords hashed with **bcrypt** (12 salt rounds).
- **JWT** access tokens (short-lived) + refresh tokens (long-lived) protect private routes.
- **Helmet**, **CORS**, and **express-rate-limit** harden the API.
- All secrets live in `.env` (gitignored) — only `.env.example` is committed.

---

## 📝 Notes

This is a portfolio project demonstrating a full-stack, AI-integrated application. API keys and database credentials must be supplied via your own `.env` file; none are included in the repository.
