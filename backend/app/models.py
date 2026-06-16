import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    resume = relationship("Resume", back_populates="user", uselist=False, cascade="all, delete-orphan")
    interviews = relationship("InterviewSession", back_populates="user", cascade="all, delete-orphan")


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    file_name = Column(String, nullable=False)
    file_path = Column(String, nullable=False)
    parsed_name = Column(String, nullable=True)
    parsed_email = Column(String, nullable=True)
    parsed_phone = Column(String, nullable=True)
    education = Column(Text, nullable=True)  # JSON or text
    experience = Column(Text, nullable=True) # JSON or text
    projects = Column(Text, nullable=True)   # JSON or text
    summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="resume")
    skills = relationship("ExtractedSkill", back_populates="resume", cascade="all, delete-orphan")


class ExtractedSkill(Base):
    __tablename__ = "extracted_skills"

    id = Column(Integer, primary_key=True, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="CASCADE"))
    skill_name = Column(String, nullable=False, index=True)

    resume = relationship("Resume", back_populates="skills")


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(String, primary_key=True, index=True)  # UUID string
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    role = Column(String, nullable=False)
    difficulty = Column(String, nullable=False)  # Easy, Medium, Hard
    question_type = Column(String, nullable=False)  # Technical, HR, Behavioral, Resume-based, Project-based
    status = Column(String, default="ongoing")  # ongoing, completed
    overall_score = Column(Integer, nullable=True)
    feedback_report = Column(Text, nullable=True)  # JSON structure
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    user = relationship("User", back_populates="interviews")
    questions = relationship("InterviewQuestion", back_populates="session", cascade="all, delete-orphan", order_by="InterviewQuestion.order")


class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, ForeignKey("interview_sessions.id", ondelete="CASCADE"))
    question_text = Column(Text, nullable=False)
    question_type = Column(String, nullable=False)
    order = Column(Integer, nullable=False)

    session = relationship("InterviewSession", back_populates="questions")
    answer = relationship("InterviewAnswer", back_populates="question", uselist=False, cascade="all, delete-orphan")


class InterviewAnswer(Base):
    __tablename__ = "interview_answers"

    id = Column(Integer, primary_key=True, index=True)
    question_id = Column(Integer, ForeignKey("interview_questions.id", ondelete="CASCADE"), unique=True)
    user_answer = Column(Text, nullable=True)
    interviewer_followup = Column(Text, nullable=True)
    score = Column(Integer, nullable=True)
    grammar_feedback = Column(Text, nullable=True)
    accuracy_feedback = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    question = relationship("InterviewQuestion", back_populates="answer")
