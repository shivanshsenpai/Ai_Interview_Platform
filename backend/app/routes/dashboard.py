import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any

from app.database import get_db
from app.models import User, Resume, InterviewSession
from app.schemas import DashboardStats
from app.auth import get_current_user

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("", response_model=DashboardStats)
def get_dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # 1. Fetch completed sessions
    sessions = db.query(InterviewSession).filter(
        InterviewSession.user_id == current_user.id,
        InterviewSession.status == "completed"
    ).order_by(InterviewSession.created_at.asc()).all()

    total_interviews = len(sessions)
    latest_score = sessions[-1].overall_score if total_interviews > 0 else None

    # 2. Build score trend data
    score_trend = []
    for s in sessions:
        date_str = s.created_at.strftime("%b %d")
        score_trend.append({
            "date": date_str,
            "score": s.overall_score or 0
        })

    # 3. Parse weak and strong topics from feedback reports
    weak_topics = set()
    strong_topics = set()
    recommended_practice_areas = set()

    for s in sessions:
        if s.feedback_report:
            try:
                report = json.loads(s.feedback_report)
                # Read weak areas
                for w in report.get("weak_areas", []):
                    # Take short representations or truncate
                    weak_topics.add(w.split(".")[0])
                # Read strengths
                for st in report.get("strengths", []):
                    strong_topics.add(st.split(".")[0])
                # Read improvements
                for imp in report.get("suggested_improvements", []):
                    recommended_practice_areas.add(imp)
            except Exception:
                pass

    # Convert to list and limit size
    weak_list = list(weak_topics)[:5]
    strong_list = list(strong_topics)[:5]
    recommended_list = list(recommended_practice_areas)[:4]

    # Defaults if empty
    if not weak_list and total_interviews > 0:
        weak_list = ["Elaborating on trade-offs", "Stating concrete project size metrics"]
    if not strong_list and total_interviews > 0:
        strong_list = ["Good grammar consistency", "Accurate baseline technology definitions"]
    if not recommended_list and total_interviews > 0:
        recommended_list = ["Use STAR layout for behavioral questions", "Brush up on system scaling patterns"]

    # 4. Resume Skill Match indicator
    resume = db.query(Resume).filter(Resume.user_id == current_user.id).first()
    if resume:
        skills_count = len(resume.skills)
        # Calculate completion match index
        resume_skill_match_percentage = min(100, 30 + skills_count * 8)
    else:
        resume_skill_match_percentage = 0

    # 5. Fetch previous interview sessions (all states, sorted descending, limit 5)
    history = db.query(InterviewSession).filter(
        InterviewSession.user_id == current_user.id
    ).order_by(InterviewSession.created_at.desc()).limit(5).all()

    return {
        "total_interviews": total_interviews,
        "latest_score": latest_score,
        "score_trend": score_trend,
        "weak_topics": weak_list,
        "strong_topics": strong_list,
        "recommended_practice_areas": recommended_list,
        "resume_skill_match_percentage": resume_skill_match_percentage,
        "history": history
    }
