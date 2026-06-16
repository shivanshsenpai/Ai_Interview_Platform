import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User, Resume, InterviewSession, InterviewQuestion, InterviewAnswer
from app.schemas import (
    InterviewStartRequest,
    InterviewAnswerRequest,
    InterviewAnswerResponse,
    SessionOut,
    SessionDetailOut
)
from app.auth import get_current_user
from app.services.ai import get_ai_provider

router = APIRouter(prefix="/interviews", tags=["Interview Session"])

@router.post("/start", response_model=SessionOut)
def start_interview(
    config: InterviewStartRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # 1. Fetch user resume for context
    resume = db.query(Resume).filter(Resume.user_id == current_user.id).first()
    resume_details = {
        "skills": [],
        "education": "",
        "projects": "",
        "experience": ""
    }
    if resume:
        resume_details = {
            "skills": [s.skill_name for s in resume.skills],
            "education": resume.education or "",
            "projects": resume.projects or "",
            "experience": resume.experience or ""
        }
    
    # 2. Get AI Provider and generate questions
    ai = get_ai_provider()
    try:
        generated = ai.generate_questions(
            role=config.role,
            difficulty=config.difficulty,
            question_type=config.question_type,
            resume_details=resume_details
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate questions: {str(e)}"
        )

    if not generated:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to generate questions. No output returned."
        )

    # 3. Create Session
    session_id = str(uuid.uuid4())
    new_session = InterviewSession(
        id=session_id,
        user_id=current_user.id,
        role=config.role,
        difficulty=config.difficulty,
        question_type=config.question_type,
        status="ongoing"
    )
    db.add(new_session)
    db.commit()

    # 4. Insert Questions into Database
    for item in generated:
        db_question = InterviewQuestion(
            session_id=session_id,
            question_text=item.get("question_text", "Could you introduce yourself?"),
            question_type=item.get("question_type", config.question_type),
            order=item.get("order", 1)
        )
        db.add(db_question)
        
    db.commit()
    db.refresh(new_session)
    return new_session

@router.post("/{session_id}/answer/{question_id}", response_model=InterviewAnswerResponse)
def submit_answer(
    session_id: str,
    question_id: int,
    payload: InterviewAnswerRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify session and owner
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
        
    if session.status != "ongoing":
        raise HTTPException(status_code=400, detail="This interview has already completed")

    # Verify question belongs to session
    question = db.query(InterviewQuestion).filter(
        InterviewQuestion.id == question_id,
        InterviewQuestion.session_id == session_id
    ).first()
    
    if not question:
        raise HTTPException(status_code=404, detail="Question not found in this session")

    ai = get_ai_provider()
    
    # Check if we already have an answer record for this question
    existing_answer = db.query(InterviewAnswer).filter(
        InterviewAnswer.question_id == question_id
    ).first()

    # Flow logic:
    # 1. User submits FIRST answer. We save the user answer, then call AI to generate a FOLLOW-UP question.
    # 2. User answers the follow-up. We append that answer to the existing response, and fetch the NEXT question.
    if not existing_answer:
        # Generate conversation transcript for the AI to understand the context
        transcript = []
        previous_questions = db.query(InterviewQuestion).filter(
            InterviewQuestion.session_id == session_id,
            InterviewQuestion.order < question.order
        ).order_by(InterviewQuestion.order).all()
        
        for pq in previous_questions:
            ans_record = db.query(InterviewAnswer).filter(InterviewAnswer.question_id == pq.id).first()
            if ans_record:
                transcript.append({"role": "interviewer", "text": pq.question_text})
                transcript.append({"role": "candidate", "text": ans_record.user_answer or ""})
                if ans_record.interviewer_followup:
                    transcript.append({"role": "interviewer", "text": ans_record.interviewer_followup})
                    # Note: we don't store followup answer separately, so it's aggregated or we omit.
        
        # Call AI for followup question
        try:
            followup_text = ai.generate_followup_question(
                previous_question=question.question_text,
                user_answer=payload.user_answer,
                transcript=transcript
            )
        except Exception:
            followup_text = "Interesting response. Can you elaborate on the business value or technical impact of that design?"
            
        new_answer = InterviewAnswer(
            question_id=question_id,
            user_answer=payload.user_answer,
            interviewer_followup=followup_text
        )
        db.add(new_answer)
        db.commit()
        
        return {
            "success": True,
            "is_finished": False,
            "followup": followup_text,
            "next_question": None
        }
        
    else:
        # This is the answer to the follow-up question
        # Append to the user answer
        appended_answer = f"{existing_answer.user_answer}\n[AI Follow-up]: {existing_answer.interviewer_followup}\n[Follow-up Answer]: {payload.user_answer}"
        existing_answer.user_answer = appended_answer
        db.commit()
        
        # Fetch the next question in sequence
        next_order = question.order + 1
        next_question = db.query(InterviewQuestion).filter(
            InterviewQuestion.session_id == session_id,
            InterviewQuestion.order == next_order
        ).first()
        
        if next_question:
            return {
                "success": True,
                "is_finished": False,
                "followup": None,
                "next_question": {
                    "id": next_question.id,
                    "question_text": next_question.question_text,
                    "order": next_question.order
                }
            }
        else:
            # All 5 questions answered including follow-ups
            return {
                "success": True,
                "is_finished": True,
                "followup": None,
                "next_question": None
            }

@router.post("/{session_id}/end", response_model=SessionDetailOut)
def end_interview(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
        
    # Collate Q&A pairs
    qa_pairs = []
    for q in session.questions:
        ans = db.query(InterviewAnswer).filter(InterviewAnswer.question_id == q.id).first()
        qa_pairs.append({
            "question": q.question_text,
            "answer": ans.user_answer if ans else "No answer provided."
        })
        
    session_details = {
        "difficulty": session.difficulty,
        "qa_pairs": qa_pairs
    }
    
    # Call AI Provider for feedback report
    ai = get_ai_provider()
    try:
        report = ai.generate_feedback(role=session.role, session_details=session_details)
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate feedback report: {str(e)}"
        )
        
    # Save feedback report and overall score
    session.overall_score = report.get("overall_score", 70)
    session.feedback_report = json.dumps(report)
    session.status = "completed"
    
    # Save individual scores back to answers
    question_evals = report.get("question_evaluations", [])
    for idx, eval_item in enumerate(question_evals):
        # Match by text or order index safely
        if idx < len(session.questions):
            q_obj = session.questions[idx]
            ans_obj = db.query(InterviewAnswer).filter(InterviewAnswer.question_id == q_obj.id).first()
            if ans_obj:
                ans_obj.score = eval_item.get("score")
                ans_obj.grammar_feedback = eval_item.get("grammar_feedback")
                ans_obj.accuracy_feedback = eval_item.get("accuracy_feedback")
                
    db.commit()
    db.refresh(session)
    return session

@router.get("/history", response_model=List[SessionOut])
def get_interview_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    sessions = db.query(InterviewSession).filter(
        InterviewSession.user_id == current_user.id
    ).order_by(InterviewSession.created_at.desc()).all()
    return sessions

@router.get("/{session_id}", response_model=SessionDetailOut)
def get_interview_details(
    session_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    return session
