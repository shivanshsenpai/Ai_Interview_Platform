from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# --- Auth Schemas ---
class UserRegister(BaseModel):
    email: EmailStr
    full_name: str
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None


# --- Resume Schemas ---
class ExtractedSkillSchema(BaseModel):
    id: int
    skill_name: str

    class Config:
        from_attributes = True

class ResumeOut(BaseModel):
    id: int
    file_name: str
    parsed_name: Optional[str] = None
    parsed_email: Optional[str] = None
    parsed_phone: Optional[str] = None
    education: Optional[str] = None
    experience: Optional[str] = None
    projects: Optional[str] = None
    summary: Optional[str] = None
    skills: List[ExtractedSkillSchema] = []
    created_at: datetime

    class Config:
        from_attributes = True

class ResumeUpdateSkills(BaseModel):
    skills: List[str]


# --- Interview Schemas ---
class InterviewStartRequest(BaseModel):
    role: str
    difficulty: str  # Easy, Medium, Hard
    question_type: str  # Technical, HR, Behavioral, Resume-based, Project-based

class InterviewAnswerRequest(BaseModel):
    user_answer: str

class InterviewAnswerResponse(BaseModel):
    success: bool
    is_finished: bool
    followup: Optional[str] = None
    next_question: Optional[dict] = None  # {id, question_text, order}

class AnswerOut(BaseModel):
    id: int
    user_answer: Optional[str] = None
    interviewer_followup: Optional[str] = None
    score: Optional[int] = None
    grammar_feedback: Optional[str] = None
    accuracy_feedback: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class QuestionOut(BaseModel):
    id: int
    question_text: str
    question_type: str
    order: int
    answer: Optional[AnswerOut] = None

    class Config:
        from_attributes = True

class SessionOut(BaseModel):
    id: str
    role: str
    difficulty: str
    question_type: str
    status: str
    overall_score: Optional[int] = None
    created_at: datetime
    questions: List[QuestionOut] = []

    class Config:
        from_attributes = True

class SessionDetailOut(SessionOut):
    feedback_report: Optional[str] = None  # Raw JSON string

    class Config:
        from_attributes = True


# --- Dashboard Schemas ---
class ScoreTrendPoint(BaseModel):
    date: str
    score: int

class DashboardStats(BaseModel):
    total_interviews: int
    latest_score: Optional[int] = None
    score_trend: List[ScoreTrendPoint] = []
    weak_topics: List[str] = []
    strong_topics: List[str] = []
    recommended_practice_areas: List[str] = []
    resume_skill_match_percentage: int
    history: List[SessionOut] = []
