# 🔌 TalentAI — API Integration & Usage Directory

This document provides a comprehensive list of all the internal, external, and library APIs utilized across the **TalentAI** project, including their target endpoints, integration locations, and purposes.

---

## 📡 Third-Party & External APIs

### 1. OpenAI APIs
The application heavily utilizes OpenAI's services for resume parsing, mock interview evaluation, question bank generation, and speech-to-text transcription.

| API Service | Endpoint | Model | Code Location | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Chat Completions** | `https://api.openai.com/v1/chat/completions` | `gpt-3.5-turbo` | [screeningService.js](file:///c:/Users/rohit/Desktop/talent-ai/server/services/screeningService.js#L81-L132) | Performs ATS resume screening, matching candidate resumes against job description constraints and generating a score (0–100). |
| **Chat Completions** | `https://api.openai.com/v1/chat/completions` | `gpt-3.5-turbo-1106` | [aiQuestionService.js](file:///c:/Users/rohit/Desktop/talent-ai/server/services/aiQuestionService.js#L69-L95) | Automatically generates structured technical, coding, and communication questions. |
| **Chat Completions** | `https://api.openai.com/v1/chat/completions` | `gpt-4o-mini` | [interviewController.js](file:///c:/Users/rohit/Desktop/talent-ai/server/controllers/interviewController.js#L54-L90) | Evaluates interview transcripts and constructs a detailed scoring report (communication, tech, confidence). |
| **Audio Transcription** | `https://api.openai.com/v1/audio/transcriptions` | `whisper-1` | [server/index.js](file:///c:/Users/rohit/Desktop/talent-ai/server/index.js#L119-L164) | Transcribes candidate audio recordings (`audio.webm`) into plain text to be graded by the LLM. |

---

### 2. Transactional Email APIs
Used to deliver invitations, shortlist updates, credentials, and notification updates to candidates.

| API Service / Library | Protocol / Endpoint | Configured Host | Code Location | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Nodemailer SMTP** | SMTP Port `587` or `465` | `smtp.gmail.com` | [emailService.js](file:///c:/Users/rohit/Desktop/talent-ai/server/services/emailService.js#L5-L40) | Sends transactional html emails (shortlist status, assessment login links). Falls back to sandboxed Ethereal SMTP service if Gmail credentials are absent. |
| **Resend API** | `https://api.resend.com/emails` | HTTP POST Rest Endpoint | [emailService.js](file:///c:/Users/rohit/Desktop/talent-ai/server/services/emailService.js#L90-L113) | Alternative mail provider invoked dynamically when `RESEND_API_KEY` is provided in `.env`. |
| **Resend Webhooks** | `/api/emails/webhook` | HTTP POST Webhook | [server/index.js](file:///c:/Users/rohit/Desktop/talent-ai/server/index.js#L370-L421) | Listens for delivery events (`email.delivered`, `email.bounced`, `email.opened`) to update database logs. |

---

### 3. Data Scraper & Ingestor APIs
Used for pipeline populating and simulated recruitment parsing.

| API Target | Scraping Library | Ingestion Point | Code Location | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **BCG Careers** | `node-fetch` + `cheerio` | `https://careers.bcg.com/...` | [bcgScraper.js](file:///c:/Users/rohit/Desktop/talent-ai/server/services/bcgScraper.js#L15-L46) | Crawls public Design Strategy job listings from BCG to map as mockup profiles inside the recruitment pipelines. |

---

## 🗄️ Database & Core Library APIs

### 1. Prisma ORM (Database API)
Interacts with the local PostgreSQL database engine using auto-generated typings.
*   **API Client**: Prisma Client (`@prisma/client`)
*   **Database Engine**: PostgreSQL
*   **Code Location**: [server/db.js](file:///c:/Users/rohit/Desktop/talent-ai/server/db.js) and [prisma/schema.prisma](file:///c:/Users/rohit/Desktop/talent-ai/prisma/schema.prisma)
*   **Compatability Layer**: Expresses custom wrapper endpoints like `get()`, `all()`, and `run()` mapped to Prisma raw queries (`$queryRaw` and `$executeRaw`) to support historic SQL commands.

### 2. Node.js Libraries (Local APIs)
*   **bcryptjs**: Used to securely hash and verify passwords using 12 salt rounds inside [authController.js](file:///c:/Users/rohit/Desktop/talent-ai/server/controllers/authController.js#L83).
*   **jsonwebtoken (JWT)**: Used to generate short-lived Access tokens (15-min) and long-lived Refresh tokens (7-day) to guard private routes. Located in [auth.js middleware](file:///c:/Users/rohit/Desktop/talent-ai/server/middleware/auth.js).
*   **pdf-parse**: Standard text extractor utility for reading candidate resume uploads. Located in [resumeController.js](file:///c:/Users/rohit/Desktop/talent-ai/server/controllers/resumeController.js).
*   **multer**: Middleware API to receive multi-part form payloads (PDF resumes, audio files) and write them to disk. Configured in [server/index.js](file:///c:/Users/rohit/Desktop/talent-ai/server/index.js#L57-L67).

---

## 🎨 Frontend Component & Rendering APIs

### 1. Monaco Code Editor API
*   **Package**: `@monaco-editor/react`
*   **Code Location**: [CodingAssessment.jsx](file:///c:/Users/rohit/Desktop/talent-ai/src/components/CodingAssessment.jsx)
*   **Purpose**: Renders the compiler layout inside the candidate exam portal, providing syntax highlights, theme control, and workspace actions.

### 2. Lucide React Icon API
*   **Package**: `lucide-react`
*   **Purpose**: Provides modern SVG vector icons for UI state indicators (e.g., pipeline status tags, timer indicators, candidate profiles).

---

> [!NOTE]
> All OpenAI, SMTP, and Resend credentials must be configured securely inside the project's [.env](file:///c:/Users/rohit/Desktop/talent-ai/.env) file. Please do not commit API keys directly to repository branches.
