import datetime
import json
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app.config import settings
from app.database import engine, Base, get_db
from app.models import User, Resume, ExtractedSkill, InterviewSession, InterviewQuestion, InterviewAnswer
from app.auth import get_password_hash
from app.routes import auth, resume, interview, dashboard

# 1. Initialize DB tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI-Based Interview Preparation System API",
    description="SaaS Backend for AI mock interviews, resume parsing, and analytics reports.",
    version="1.0.0"
)

# 2. CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 3. Register routers
app.include_router(auth.router, prefix="/api")
app.include_router(resume.router, prefix="/api")
app.include_router(interview.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")


# 4. Roles list
SUPPORTED_ROLES = [
    "Frontend Developer",
    "Java Developer",
    "Python Developer",
    "Full Stack Developer",
    "Data Analyst",
    "HR Interview",
    "UPSC Personality Interview",
    "Cybersecurity Analyst",
    "Salesforce Developer"
]

@app.get("/api/roles", tags=["Utility"])
def get_supported_roles():
    return SUPPORTED_ROLES


# 5. Demo Seeding Endpoint
@app.post("/api/seed-demo", tags=["Utility"])
def seed_demo_data(db: Session = Depends(get_db)):
    demo_email = "demo@gmail.com"
    
    # 1. Check if demo user exists
    demo_user = db.query(User).filter(User.email == demo_email).first()
    if demo_user:
        # Clear out existing demo data to re-seed cleanly
        db.query(InterviewSession).filter(InterviewSession.user_id == demo_user.id).delete()
        db.query(Resume).filter(Resume.user_id == demo_user.id).delete()
        db.delete(demo_user)
        db.commit()

    # 2. Create Demo User
    hashed_pwd = get_password_hash("user")
    demo_user = User(
        email=demo_email,
        full_name="Vivek",
        hashed_password=hashed_pwd
    )
    db.add(demo_user)
    db.commit()
    db.refresh(demo_user)

    # 3. Create Demo Resume
    demo_resume = Resume(
        user_id=demo_user.id,
        file_name="Vivek_Resume.pdf",
        file_path="./app/uploads/demo_vivek.pdf",
        parsed_name="Vivek",
        parsed_email=demo_email,
        parsed_phone="+1-555-0199",
        education="Bachelor of Science in Computer Science\nUniversity of Washington, 2020 - 2024",
        experience="Software Engineering Intern at TechCorp (June 2023 - Sept 2023)\n- Developed REST APIs in Python FastAPI\n- Created React client widgets\nFreelance Full-Stack Developer (2022 - Present)\n- Built responsive platforms using Node.js and SQLite",
        projects="E-Commerce API Service\nBuilt high-throughput inventory routing using Python and Docker.\nPortfolio site\nResponsive Vite/React interface utilizing glassmorphism animations.",
        summary="Ambitious Software Engineer with experience writing Python, TypeScript, React and designing clean PostgreSQL databases. Certified Cloud Developer."
    )
    db.add(demo_resume)
    db.commit()
    db.refresh(demo_resume)

    # Add Skills
    demo_skills = ["React", "JavaScript", "TypeScript", "Python", "FastAPI", "Node.js", "Docker", "PostgreSQL", "SQLite", "Git"]
    for s in demo_skills:
        skill_entry = ExtractedSkill(resume_id=demo_resume.id, skill_name=s)
        db.add(skill_entry)
    db.commit()

    # 4. Create Mock completed interviews over a timeline to build a chart
    dates = [
        datetime.datetime.utcnow() - datetime.timedelta(days=5),
        datetime.datetime.utcnow() - datetime.timedelta(days=3),
        datetime.datetime.utcnow() - datetime.timedelta(days=1)
    ]
    scores = [68, 79, 88]
    difficulties = ["Easy", "Medium", "Hard"]
    roles = ["Frontend Developer", "Python Developer", "Full Stack Developer"]

    for i in range(3):
        session_id = f"demo-session-uuid-00{i}"
        
        # Feedback details
        report_data = {
            "overall_score": scores[i],
            "technical_accuracy_score": scores[i] - 3,
            "communication_score": scores[i] + 4,
            "grammar_score": scores[i] + 2,
            "confidence_score": scores[i] - 2,
            "role_fit_score": scores[i] + 1,
            "strengths": [
                "Good core understanding of framework fundamentals.",
                "Well-paced communication style and structure."
            ],
            "weak_areas": [
                "Could expand on system optimization or query latency profiling details.",
                "Lacked mention of testing strategies (e.g. Unit tests, integration schemas)."
            ],
            "missing_keywords": ["Unit Testing", "Scalability", "API Documentation"],
            "question_evaluations": [
                {
                    "question": "What is the difference between state and props in React?",
                    "answer": "State is internal data that a component maintains. Props are read-only properties passed down from parents.",
                    "score": scores[i],
                    "grammar_feedback": "Perfect grammar and sentence structure.",
                    "accuracy_feedback": "Accurately defines the parameters. Could mention reconciliation behaviors.",
                    "better_answer": "State represents mutable local data, managed within the component. Props are immutable parameters received from an ancestor component."
                },
                {
                    "question": "How do you handle asynchronous actions in your applications?",
                    "answer": "I use promises and async/await syntax in Javascript to execute non-blocking operations.",
                    "score": scores[i] + 4,
                    "grammar_feedback": "Clear explanation with active voice.",
                    "accuracy_feedback": "Accurate details. Good inclusion of language patterns.",
                    "better_answer": "Utilize async/await syntax along with try-catch handlers to write readable asynchronous promises. You can also implement robust loading/error states in React components."
                }
            ],
            "suggested_improvements": [
                "Implement robust test suites in your projects.",
                "Incorporate caching strategies like Redis to optimize API speed."
            ],
            "recommended_learning_topics": [
                "Distributed System Architectures",
                "Advanced React Fiber Hook Internals"
            ],
            "recommended_free_resources": [
                {"title": "freeCodeCamp Curriculum", "url": "https://www.freecodecamp.org"},
                {"title": "Roadmap.sh Backend Roadmap", "url": "https://roadmap.sh/backend"}
            ]
        }

        session = InterviewSession(
            id=session_id,
            user_id=demo_user.id,
            role=roles[i],
            difficulty=difficulties[i],
            question_type="Technical",
            status="completed",
            overall_score=scores[i],
            feedback_report=json.dumps(report_data),
            created_at=dates[i]
        )
        db.add(session)
        db.commit()

        # Add mock questions & answers
        for q_idx, q_eval in enumerate(report_data["question_evaluations"]):
            q_obj = InterviewQuestion(
                session_id=session_id,
                question_text=q_eval["question"],
                question_type="Technical",
                order=q_idx + 1
            )
            db.add(q_obj)
            db.commit()
            db.refresh(q_obj)

            ans_obj = InterviewAnswer(
                question_id=q_obj.id,
                user_answer=q_eval["answer"],
                interviewer_followup="Can you elaborate on how you would debug that?",
                score=q_eval["score"],
                grammar_feedback=q_eval["grammar_feedback"],
                accuracy_feedback=q_eval["accuracy_feedback"]
            )
            db.add(ans_obj)
            db.commit()

    return {
        "success": True,
        "message": "Demo data seeded successfully!",
        "demo_user": {
            "email": demo_email,
            "password": "user"
        }
    }


# Root route for server health check
@app.get("/")
def read_root():
    return {
        "status": "healthy",
        "message": "AI-Based Interview Preparation System API is running."
    }
