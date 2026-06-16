# Prepair.AI - AI-Based SaaS Interview Preparation System

Prepair.AI is a production-grade SaaS mock interview training platform. It enables candidates to upload resumes, target specialized job roles, answer interview prompts using real-time voice recognition, receive dynamic AI follow-up questions, and view granular diagnostic feedback reports.

The platform is designed to be **completely self-sufficient** and runs out-of-the-box on free-tier APIs and local databases.

---

## 🌟 Key Features

1. **Sleek SaaS Layout**: A high-fidelity dark/light interface with glassmorphic cards, Outfit typography, responsive grid views, and smooth micro-animations.
2. **Contact-Aware Resume Parser**: Accepts PDF and DOCX uploads, automatically extracting skills, educational landmarks, project bullet points, and email/phone info using light regex heuristics.
3. **Editable Skill Matrix**: Interactive skill tags uploader that allows candidates to customize extracted skills tags to calibrate interview generation.
4. **AI-Driven Interviewer Room**:
   - Sequential 5-question chatbot flow.
   - Dynamic AI follow-up questions tailored to your answer.
   - Real-time countdown timer.
   - Speech synthesis (TTS) to read questions out loud.
   - Speech recognition (STT) to dictate verbal answers.
5. **Granular Performance Dashboard**: Includes historical score trends utilizing Recharts, diagnostic strengths/weaknesses cards, and progress meters.
6. **Detailed Scorecard Reports**: Granular scoring of technical correctness, grammar, confidence, and role-fit. Compiles side-by-side evaluations comparing candidate responses with optimal answers. Includes copy action items and downloadable print-friendly layouts.
7. **Demo Seeding Mode**: Creates a pre-populated test account (`demo@interviewprep.com`) on button click containing parsed CV logs and multiple completed attempts to view chart timelines instantly.

---

## 🛠️ Technology Stack

* **Frontend**:
  - React.js with Vite
  - TypeScript
  - Tailwind CSS v4 with PostCSS
  - React Router
  - Recharts (Analytics Charts)
  - Lucide Icons (SaaS Vectors)
* **Backend**:
  - FastAPI (Python 3.8+)
  - SQLAlchemy & SQLite (Local database)
  - PyJWT & Passlib (Auth tokens & bcrypt hashing)
  - PDFPlumber & Python-Docx (Resume processing)
* **AI Engine**:
  - Direct HTTP interface to Gemini Developer API (free-tier `gemini-1.5-flash`).
  - **Mock AI fallback**: Detailed rule-based question & evaluation generator. Automatically runs if `GEMINI_API_KEY` is absent, preventing system failures.
  - **Ollama integration**: Optional local LLM setup support (e.g. `llama3` or `mistral`).

---

## 📂 Folder Structure

```
AI_interview/
├── backend/
│   ├── app/
│   │   ├── routes/          # API route controllers (auth, resume, interview, dashboard)
│   │   ├── services/        # Logic handlers (ai.py provider interfaces, parser.py CV parsers)
│   │   ├── uploads/         # Local storage folder for candidate resumes
│   │   ├── config.py        # Environment settings (Pydantic Settings)
│   │   ├── database.py      # SQLAlchemy DB configurations
│   │   ├── models.py        # SQLite Database models
│   │   ├── schemas.py       # Input/Output validation models (Pydantic)
│   │   └── main.py          # FastAPI application initialization
│   ├── .env                 # Local environment variables
│   ├── .env.example         # Variables template
│   └── requirements.txt     # Python backend dependencies
├── frontend/
│   ├── src/
│   │   ├── components/      # Shared elements (Layout, Navbar, Sidebar, ThemeToggle)
│   │   ├── context/         # AuthContext provider
│   │   ├── pages/           # Pages (Landing, Login, Register, Dashboard, Resume, Roles, Interview, Feedback, History, Profile)
│   │   ├── App.tsx          # Client routing
│   │   ├── index.css        # Main stylesheet & custom styling
│   │   └── main.tsx         # Node entrypoint
│   ├── index.html           # HTML template
│   ├── package.json         # Node scripts & dependencies
│   ├── postcss.config.js    # PostCSS loaders
│   └── tailwind.config.js   # Tailwind configurations
└── README.md                # System documentation
```

---

## ⚡ Setup & Launch Instructions

Ensure you have **Python 3.8+** and **Node.js 18+** installed.

### 1. Launch Backend Server

Navigate to the `backend` folder:
```bash
cd backend
```

Create a virtual environment and activate it:
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

Install backend dependencies:
```bash
pip install -r requirements.txt
```

Verify your environment configuration. The setup process creates a default `.env` file with `AI_PROVIDER=mock`. To enable the Gemini Developer API, edit `.env`:
```env
# backend/.env
DATABASE_URL=sqlite:///./interview_prep.db
JWT_SECRET_KEY=supersecretkeyreplaceinproduction1234567890
ACCESS_TOKEN_EXPIRE_MINUTES=60
AI_PROVIDER=gemini
GEMINI_API_KEY=YOUR_FREE_GEMINI_API_KEY
```

Start the FastAPI application:
```bash
uvicorn app.main:app --reload
```
The server starts on `http://127.0.0.1:8000`. You can inspect documentation at `http://127.0.0.1:8000/docs`.

---

### 2. Launch Frontend Application

Open a new terminal session and navigate to the `frontend` folder:
```bash
cd frontend
```

Install packages:
```bash
npm install
```

Start the Vite development dev server:
```bash
npm run dev
```
The frontend is served locally on `http://localhost:5173`.

---

## 🤖 AI Mode Options

Prepair.AI supports three configurations in `backend/.env` under `AI_PROVIDER`:

1. **`mock` (Default / Demo)**: Run without any internet connection. It matches the skills extracted from your resume against its local database to generate realistic custom questions and creates comprehensive graded feedback reports with simulated scores.
2. **`gemini` (Gen-AI Mode)**: Queries the Gemini developer free tier API. Paste your key in `GEMINI_API_KEY` to run. If the key is left empty, the server automatically alerts and falls back to `mock` mode.
3. **`ollama` (Local LLM Mode)**: Query local model servers. Ensure Ollama is running (`ollama run llama3`) on `OllamaBaseURL` (`http://localhost:11434`).

---

## 📝 REST API Routes

### Authentication
* `POST /api/auth/register` - Register new credentials
* `POST /api/auth/login` - Verify credentials and obtain JWT token
* `GET /api/auth/me` - Read active profile

### Resume Profile
* `POST /api/resume/upload` - Upload PDF/DOCX and parse contents
* `GET /api/resume/me` - Fetch parsed details
* `PUT /api/resume/update` - Update extracted skills list

### Interview flow
* `GET /api/roles` - Get list of standard job roles
* `POST /api/interviews/start` - Initialize mock session and questions
* `POST /api/interviews/{session_id}/answer/{question_id}` - Save answer, generate dynamic followup
* `POST /api/interviews/{session_id}/end` - Halt session, compile feedback analytics

### Metrics & Utilities
* `GET /api/dashboard` - Fetch dashboard statistics, scores list and analytics
* `GET /api/interviews/history` - Fetch recent mock sessions list
* `POST /api/seed-demo` - Seed user `demo@interviewprep.com` with data

---

## 🔮 Future Improvements

- Add peer comparison analytics.
- Integrate WebRTC to capture video recordings of candidates.
- Add code execution environments for code evaluations directly in chat.
