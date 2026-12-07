npm # 🗺️ TalentAI — Complete Architecture Diagram & Data Flows

This document details the multi-tier system architecture of TalentAI and traces step-by-step sequences for the platform's primary data flows.

---

## 📐 Multi-Tier System Diagram

The system architecture is structured across five logic tiers, detailing client components, communication channels, security filters, backend services, database maps, and external integrations.

```mermaid
graph TB
    %% Client Tier
    subgraph Client Tier [Frontend: React 19 + Vite 8]
        subgraph Candidate Portal
            CP_JS[Job Search Module]
            CP_RA[Resume Analyzer View]
            CP_MI[Mock Interview View]
        end
        subgraph Recruiter Dashboard
            RD_KPI[KPI & Analytics Cards]
            RD_PM[Pipeline Tracking Table]
            RD_AB[Assessment Creator]
            RD_BOT[AI Recruiter Chatbot]
        end
        subgraph Auth Interface
            AU_LR[Login & Register Screen]
            AU_PR[Password Reset Screen]
        end
    end

    %% Network / Protocol Layer
    CP_JS & CP_RA & CP_MI & RD_KPI & RD_PM & RD_AB & RD_BOT & AU_LR & AU_PR ====>|HTTPS Requests / HttpOnly Cookies / JWT| API_Gateway

    %% Backend Server Tier
    subgraph Server Tier [Backend: Node.js + Express 5]
        API_Gateway[Express API Router]
        
        subgraph Security & Middleware
            MW_HELM[Helmet Security Headers]
            MW_CORS[CORS Access Restriction]
            MW_RATE[Login Rate Limiting]
            MW_AUTH[JWT Verification / RBAC Guards]
            MW_MULT[Multer File Parser]
        end
        
        subgraph Controllers
            C_AUTH[Auth Controller]
            C_JOBS[Job & Career Controller]
            C_CAND[Candidate Test Controller]
            C_SCRAPE[BCG Scraper Controller]
        end
        
        subgraph Application Services
            S_EMAIL[Email Dispatcher & Retry Worker]
            S_NOTIF[Notification Service]
            S_PARSER[PDF Parser Service]
        end
        
        API_Gateway --> Security & Middleware
        Security & Middleware --> Controllers
        Controllers --> Application Services
    end

    %% Storage & Database Tier
    subgraph Database Tier [Storage & Mapping]
        DB_Wrapper[db.js Query Compatibility Layer]
        PR_CLIENT[Prisma Client ORM]
        DB_POSTGRES[(PostgreSQL Database)]
        DIR_UPLOADS[uploads/ Local Media Storage]
        
        Application Services & Controllers --> DB_Wrapper
        DB_Wrapper --> PR_CLIENT
        PR_CLIENT --> DB_POSTGRES
        MW_MULT -.->|Saves PDF & WebM files| DIR_UPLOADS
    end

    %% External Systems Tier
    subgraph External Systems [Third-Party Integrations]
        EXT_OPENAI[OpenAI Whisper Audio API]
        EXT_SMTP[SMTP Mail Server Gmail]
        EXT_GOOGLE[Google SSO OAuth Identity]
        EXT_BCG[BCG Applicant Portal]
        
        C_AUTH -->|OAuth Auth Flow| EXT_GOOGLE
        C_CAND -->|Speech-to-Text Transcription| EXT_OPENAI
        S_EMAIL -->|Nodemailer delivery| EXT_SMTP
        C_SCRAPE -->|Puppeteer Crawling| EXT_BCG
    end
    
    classDef client fill:#e0f2fe,stroke:#0284c7,stroke-width:2px;
    classDef server fill:#f0fdf4,stroke:#16a34a,stroke-width:2px;
    classDef db fill:#faf5ff,stroke:#7c3aed,stroke-width:2px;
    classDef ext fill:#fff7ed,stroke:#ea580c,stroke-width:2px;
    
    class Client_Tier,CP_JS,CP_RA,CP_MI,RD_KPI,RD_PM,RD_AB,RD_BOT,AU_LR,AU_PR client;
    class Server_Tier,API_Gateway,MW_HELM,MW_CORS,MW_RATE,MW_AUTH,MW_MULT,C_AUTH,C_JOBS,C_CAND,C_SCRAPE,S_EMAIL,S_NOTIF,S_PARSER server;
    class Database_Tier,DB_Wrapper,PR_CLIENT,DB_POSTGRES,DIR_UPLOADS db;
    class External_Systems,EXT_OPENAI,EXT_SMTP,EXT_GOOGLE,EXT_BCG ext;
```

---

## 🗃️ System Component Glossary

### 1. Client Tier (Frontend React Application)
*   **Candidate Portal**: Houses candidate actions. Evaluates resumes, crawls active job boards, and handles audio mock interviews and timed technical MCQs.
*   **Recruiter Dashboard**: An analytics board summarizing hiring numbers. It manages job posts, allows candidate evaluation downloads, tracks pipeline stages, and hosts the Recruiter chatbot.
*   **Auth Interface**: Renders the credential sign-ups, login inputs, and reset verification states.

### 2. Server Tier (Express & Middlewares)
*   **Security Policies**: `helmet()` modifies response headers to prevent hijacking, and `cors()` locks incoming requests to the client server domains.
*   **Access Token Middleware**: Parses cookie tokens and runs Role-Based Access Control (RBAC) validations (`requireRecruiter` or `authenticateToken`).
*   **Multer File System**: Intercepts file streams, saves resume PDFs and recording audio WebMs inside `uploads/`, and verifies size constraints (5MB max).

### 3. Database & Storage Tier (Data Engines)
*   **db.js Compatibility Wrapper**: An internal database abstraction wrapper. It captures parameterized legacy raw SQL strings and redirects them to PostgreSQL using Prisma's raw execution client to ensure total backward compatibility.
*   **Prisma Client ORM**: Autogenerated Javascript API managing PostgreSQL database schemas and connection limits.
*   **PostgreSQL**: Unified object-relational database mapping data across users, jobs, resumes, schedules, interview details, and email dispatch records.

---

## 🔄 Sequence Flows: How Data Moves

The sequences below trace the exact flow of data through the architecture tiers.

### 1. Resume Upload & ATS Analysis

```
[Candidate View] ──(Upload PDF Resume)──> [Express / Multer] ──(Writes File)──> [uploads/ folder]
       │                                                                               │
[React displays] <──(Return JSON scores)── [ResumeController] <──(Raw Text Extract)── [PDF-Parse]
```

1.  A candidate uploads their resume PDF through the [ResumeAnalyzer.jsx](file:///c:/Users/rohit/Desktop/talent-ai/src/components/ResumeAnalyzer.jsx) component.
2.  The React client compiles a `FormData` block and sends it via POST to the backend route `/api/resumes/analyze`.
3.  The Express server triggers the **Multer** middleware, writing the file to the local [uploads/](file:///c:/Users/rohit/Desktop/talent-ai/uploads/) folder with a timestamp prefix.
4.  The request reaches `resumeController.js`. It invokes **PDF-Parse** to extract all plain-text content from the cached resume.
5.  The controller evaluates the extracted string against the target job requirements, generating an overall ATS compatibility score, matched keywords list, missing keywords list, and actionable recommendations.
6.  The controller saves this data to the `resumes` and `job_applications` tables using Prisma.
7.  The server sends the compiled evaluation back as a JSON payload, and React displays the analysis score and feedback to the candidate.

---

### 2. Candidate Audio Mock Interview Transcription

```
[MockInterview Screen] ──(WebM Audio Stream)──> [Express / Multer] ──(Temporary File)──> [uploads/ folder]
          │                                                                                    │
[Candidate answers] <──(Evaluation & Transcripts)── [CandidateController] <──(JSON string)── [OpenAI Whisper]
```

1.  A candidate answers a voice question in [MockInterview.jsx](file:///c:/Users/rohit/Desktop/talent-ai/src/components/MockInterview.jsx) using the browser's `MediaRecorder` API.
2.  The voice answer is sent as a WebM audio stream to the `/api/transcribe` endpoint.
3.  Express saves the stream to the local [uploads/](file:///c:/Users/rohit/Desktop/talent-ai/uploads/) folder via Multer.
4.  The controller reads the file, converts it into a standard Node Blob, and makes a POST request to the **OpenAI Whisper API** (`/v1/audio/transcriptions`) with the file payload.
5.  OpenAI Whisper transcribes the candidate's speech and returns a JSON object containing the text transcription.
6.  The backend server immediately unlinks (deletes) the local audio file from `uploads/` to save disk space.
7.  The transcribed text is evaluated by the controller and stored in the PostgreSQL `interviews` table via Prisma. The transcription text is then returned to the candidate's web page.

---

### 3. Recruiter Pipeline Query via AI Chatbot

```
[Recruiter Chat UI] ──("top candidates" query)──> [Chatbot Controller]
         │                                               │
[UI lists profiles] <──(Returns candidate list)─── [Queries db.js Wrapper] ──> [PostgreSQL Table]
```

1.  A recruiter opens the floating AI Chatbot widget in the dashboard and inputs a query (e.g. `"top candidates"`).
2.  The UI forwards this query via POST to the chatbot message controller.
3.  The controller matches the query keywords and executes database query calls through `db.js`.
4.  `db.js` uses Prisma client to fetch candidate records from the `users` and `job_applications` PostgreSQL tables, sorting profiles by their overall score (`orderBy: { matchScore: 'desc' }`).
5.  Prisma returns the sorted records to the controller.
6.  The controller compiles candidate names, applied positions, and scores into a chat response block. The chatbot UI displays this list to the recruiter.

---

### 4. Background Email Retry Worker

```
[Recruiter Action] ──(Invite Candidate)──> [Email Service] ──(Attempt SMTP Dispatch)──> [SMTP Server (Gmail)]
                                                 │                                            │ (If Connection Timeout)
                                                 └───(Create log with "pending" status)───> [email_logs Table]
                                                                                              │
[Email Delivered] <──(Updates log to "delivered") <── [Email Retry Worker] <──(Exponential Retries)┘
```

1.  A recruiter moves a candidate to the "Assessment" stage in the dashboard, triggering an automatic email invitation.
2.  The controller calls `sendEmail()` in the email service (`server/services/emailService.js`).
3.  The service attempts to send the email immediately using Gmail's SMTP servers (`smtp.gmail.com`).
4.  If the connection drops or the attempt times out:
    *   The service logs the attempt in the `email_logs` database table with a `pending` status.
    *   The service schedules a retry timestamp and increments the retry count.
5.  An autonomous background process, `startEmailRetryWorker()`, runs continuously in the background on the server.
6.  The worker polls the `email_logs` table for logs that are `pending` and have reached their scheduled retry time.
7.  The worker attempts to resend the email using an exponential backoff algorithm (e.g., doubling the wait time after each failure).
8.  Once successfully sent, the worker updates the log status to `delivered` in the PostgreSQL database.
