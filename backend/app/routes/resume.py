import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models import User, Resume, ExtractedSkill
from app.schemas import ResumeOut, ResumeUpdateSkills
from app.auth import get_current_user
from app.config import settings
from app.services.parser import parse_resume

router = APIRouter(prefix="/resume", tags=["Resume"])

# Allowed extensions
ALLOWED_EXTENSIONS = {".pdf", ".docx"}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 Megabytes

@router.post("/upload", response_model=ResumeOut)
def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # 1. Validate File Extension
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file format. Only PDF and DOCX are supported."
        )

    # 2. Save File locally with random name to avoid collisions
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    dest_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
    
    # Read and validate size
    try:
        content = file.file.read()
        if len(content) > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File is too large. Maximum size is 5MB."
            )
        
        with open(dest_path, "wb") as f:
            f.write(content)
            
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Could not save uploaded file: {str(e)}"
        )

    # 3. Parse File content
    parsed_info = parse_resume(dest_path)

    # 4. Check if user already has a resume
    existing_resume = db.query(Resume).filter(Resume.user_id == current_user.id).first()
    
    if existing_resume:
        # Delete old file if it exists
        if os.path.exists(existing_resume.file_path):
            try:
                os.remove(existing_resume.file_path)
            except Exception:
                pass
        
        # Update resume
        existing_resume.file_name = file.filename
        existing_resume.file_path = dest_path
        existing_resume.parsed_name = parsed_info["name"]
        existing_resume.parsed_email = parsed_info["email"]
        existing_resume.parsed_phone = parsed_info["phone"]
        existing_resume.education = parsed_info["education"]
        existing_resume.experience = parsed_info["experience"]
        existing_resume.projects = parsed_info["projects"]
        existing_resume.summary = parsed_info["summary"]
        
        # Remove old skills
        db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == existing_resume.id).delete()
        
        active_resume = existing_resume
    else:
        # Create new resume
        new_resume = Resume(
            user_id=current_user.id,
            file_name=file.filename,
            file_path=dest_path,
            parsed_name=parsed_info["name"],
            parsed_email=parsed_info["email"],
            parsed_phone=parsed_info["phone"],
            education=parsed_info["education"],
            experience=parsed_info["experience"],
            projects=parsed_info["projects"],
            summary=parsed_info["summary"]
        )
        db.add(new_resume)
        db.commit()
        db.refresh(new_resume)
        
        active_resume = new_resume

    # Add newly parsed skills
    for skill_name in parsed_info["skills"]:
        skill_entry = ExtractedSkill(resume_id=active_resume.id, skill_name=skill_name)
        db.add(skill_entry)
        
    db.commit()
    db.refresh(active_resume)
    
    return active_resume

@router.get("/me", response_model=ResumeOut)
def get_my_resume(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resume = db.query(Resume).filter(Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume profile found. Please upload a resume first."
        )
    return resume

@router.put("/update", response_model=ResumeOut)
def update_resume_skills(
    skills_in: ResumeUpdateSkills,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    resume = db.query(Resume).filter(Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No resume profile found. Please upload a resume first."
        )
        
    # Clear old skills and rewrite
    db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == resume.id).delete()
    for skill_name in skills_in.skills:
        skill_entry = ExtractedSkill(resume_id=resume.id, skill_name=skill_name)
        db.add(skill_entry)
        
    db.commit()
    db.refresh(resume)
    return resume
