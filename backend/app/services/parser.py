import re
import os
import pdfplumber
import docx
from typing import Dict, List, Any

# Define a comprehensive database of standard tech and interview skills
TECH_KEYWORDS = [
    # Languages
    "python", "javascript", "typescript", "java", "c++", "c#", "ruby", "go", "golang", "rust", "php", "swift", "kotlin", "scala", "r", "sql", "html", "css", "sass", "less",
    # Frontend
    "react", "react.js", "next.js", "vue", "vue.js", "angular", "svelte", "redux", "tailwind", "tailwindcss", "bootstrap", "webpack", "vite", "jquery", "ajax", "graphql",
    # Backend & Frameworks
    "django", "flask", "fastapi", "spring", "spring boot", "node", "node.js", "express", "express.js", "ruby on rails", "rails", ".net", "asp.net", "laravel", "nest.js",
    # Databases
    "postgresql", "postgres", "mysql", "sqlite", "mongodb", "redis", "cassandra", "dynamodb", "mariadb", "oracle", "sql server", "firebase", "supabase", "elasticsearch",
    # Cloud & DevOps
    "aws", "amazon web services", "gcp", "google cloud", "azure", "docker", "kubernetes", "k8s", "jenkins", "git", "github", "gitlab", "ci/cd", "terraform", "ansible", "nginx", "linux",
    # Data Science & ML
    "pandas", "numpy", "scikit-learn", "sklearn", "tensorflow", "pytorch", "keras", "matplotlib", "seaborn", "spark", "hadoop", "powerbi", "tableau", "excel", "machine learning", "deep learning", "nlp", "computer vision",
    # Salesforce & CRM
    "salesforce", "apex", "visualforce", "soql", "lightning", "crm",
    # Security & Administration
    "cybersecurity", "firewall", "wireshark", "penetration testing", "siem", "active directory", "dns", "dhcp",
    # Methodologies / Concepts
    "agile", "scrum", "jira", "rest api", "rest", "soap", "grpc", "microservices", "system design", "data structures", "algorithms", "oop", "object-oriented programming"
]

def extract_text_from_pdf(file_path: str) -> str:
    text = ""
    try:
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
    except Exception as e:
        print(f"Error reading PDF {file_path}: {e}")
    return text

def extract_text_from_docx(file_path: str) -> str:
    text = ""
    try:
        doc = docx.Document(file_path)
        for para in doc.paragraphs:
            text += para.text + "\n"
    except Exception as e:
        print(f"Error reading DOCX {file_path}: {e}")
    return text

def clean_text(text: str) -> str:
    # Replace multiple whitespaces/newlines with single ones
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def parse_resume(file_path: str) -> Dict[str, Any]:
    file_ext = os.path.splitext(file_path)[1].lower()
    
    if file_ext == ".pdf":
        raw_text = extract_text_from_pdf(file_path)
    elif file_ext == ".docx":
        raw_text = extract_text_from_docx(file_path)
    else:
        raw_text = ""
        
    if not raw_text.strip():
        return {
            "name": "Unknown Candidate",
            "email": "",
            "phone": "",
            "skills": [],
            "education": "",
            "projects": "",
            "experience": "",
            "summary": "No readable content found in resume."
        }

    # 1. Email Extraction
    email_match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', raw_text)
    email = email_match.group(0) if email_match else ""

    # 2. Phone Extraction
    # Matches formats like +1-234-567-8901, (123) 456-7890, 1234567890, etc.
    phone_match = re.search(r'(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', raw_text)
    phone = phone_match.group(0) if phone_match else ""

    # 3. Name Extraction (Guessing)
    # Frequently the candidate's name is in the first non-empty line
    lines = [line.strip() for line in raw_text.split("\n") if line.strip()]
    guessed_name = "Candidate"
    if lines:
        # Avoid lines that look like emails or contact info
        for line in lines[:3]:
            if "@" not in line and not any(char.isdigit() for char in line) and len(line.split()) <= 4:
                guessed_name = line
                break

    # 4. Skill Extraction
    extracted_skills = []
    # Convert text to lowercase for comparison, keeping word boundary matches
    lowercase_text = raw_text.lower()
    for skill in TECH_KEYWORDS:
        # Escape special characters in skill (like c++)
        escaped_skill = re.escape(skill)
        # Use regex to match full words/skills
        # For C++ or .NET we don't necessarily have a word boundary on both sides, so handle it
        if '+' in skill or '.' in skill or '#' in skill:
            pattern = rf'(?:^|[\s,;:\(\)])({escaped_skill})(?:$|[\s,;:\(\)])'
        else:
            pattern = rf'\b{escaped_skill}\b'
            
        if re.search(pattern, lowercase_text):
            # Map back to professional naming representation
            # Find matching entry and append capitalization standard
            display_name = skill
            if skill == "python": display_name = "Python"
            elif skill == "javascript": display_name = "JavaScript"
            elif skill == "typescript": display_name = "TypeScript"
            elif skill == "java": display_name = "Java"
            elif skill == "c++": display_name = "C++"
            elif skill == "c#": display_name = "C#"
            elif skill == "html": display_name = "HTML"
            elif skill == "css": display_name = "CSS"
            elif skill == "react" or skill == "react.js": display_name = "React"
            elif skill == "next.js": display_name = "Next.js"
            elif skill == "vue" or skill == "vue.js": display_name = "Vue"
            elif skill == "angular": display_name = "Angular"
            elif skill == "svelte": display_name = "Svelte"
            elif skill == "spring boot": display_name = "Spring Boot"
            elif skill == "node" or skill == "node.js": display_name = "Node.js"
            elif skill == "fastapi": display_name = "FastAPI"
            elif skill == "django": display_name = "Django"
            elif skill == "flask": display_name = "Flask"
            elif skill == "postgresql" or skill == "postgres": display_name = "PostgreSQL"
            elif skill == "mysql": display_name = "MySQL"
            elif skill == "sqlite": display_name = "SQLite"
            elif skill == "mongodb": display_name = "MongoDB"
            elif skill == "redis": display_name = "Redis"
            elif skill == "docker": display_name = "Docker"
            elif skill == "kubernetes" or skill == "k8s": display_name = "Kubernetes"
            elif skill == "aws" or skill == "amazon web services": display_name = "AWS"
            elif skill == "gcp" or skill == "google cloud": display_name = "GCP"
            elif skill == "azure": display_name = "Azure"
            elif skill == "git": display_name = "Git"
            elif skill == "github": display_name = "GitHub"
            elif skill == "ci/cd": display_name = "CI/CD"
            elif skill == "pandas": display_name = "Pandas"
            elif skill == "numpy": display_name = "NumPy"
            elif skill == "scikit-learn" or skill == "sklearn": display_name = "Scikit-Learn"
            elif skill == "tensorflow": display_name = "TensorFlow"
            elif skill == "pytorch": display_name = "PyTorch"
            elif skill == "cybersecurity": display_name = "Cybersecurity"
            elif skill == "salesforce": display_name = "Salesforce"
            else:
                display_name = skill.title()
            
            if display_name not in extracted_skills:
                extracted_skills.append(display_name)

    # 5. Block Extraction: Education, Projects, Experience
    # We slice text based on headers to find details
    education_text = ""
    experience_text = ""
    projects_text = ""
    
    # Simple lines scanning method
    raw_lines = raw_text.split("\n")
    current_section = None
    
    for line in raw_lines:
        line_clean = line.strip()
        line_lower = line_clean.lower()
        if not line_clean:
            continue
            
        # Detect headers
        if any(h in line_lower for h in ["education", "academic background", "qualification", "studies"]):
            current_section = "education"
            continue
        elif any(h in line_lower for h in ["work experience", "professional experience", "experience", "employment history", "history"]):
            current_section = "experience"
            continue
        elif any(h in line_lower for h in ["projects", "personal projects", "academic projects", "key projects"]):
            current_section = "projects"
            continue
        elif any(h in line_lower for h in ["skills", "technical skills", "technologies", "expertise"]):
            current_section = "skills"
            continue
        elif any(h in line_lower for h in ["summary", "objective", "profile", "about me"]):
            current_section = "summary"
            continue
            
        # Add to matching block
        if current_section == "education" and len(education_text) < 1000:
            education_text += line_clean + "\n"
        elif current_section == "experience" and len(experience_text) < 1500:
            experience_text += line_clean + "\n"
        elif current_section == "projects" and len(projects_text) < 1500:
            projects_text += line_clean + "\n"

    # Summarize content
    text_summary = clean_text(raw_text[:400]) + "..."

    return {
        "name": guessed_name,
        "email": email,
        "phone": phone,
        "skills": extracted_skills,
        "education": education_text.strip() or "Not specified in resume",
        "projects": projects_text.strip() or "Not specified in resume",
        "experience": experience_text.strip() or "Not specified in resume",
        "summary": text_summary
    }
