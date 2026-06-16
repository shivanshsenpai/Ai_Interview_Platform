import json
import random
import httpx
from typing import List, Dict, Any, Optional
from app.config import settings

# --- Abstract Base Provider ---
class AIProvider:
    def generate_questions(self, role: str, difficulty: str, question_type: str, resume_details: dict) -> List[Dict[str, Any]]:
        raise NotImplementedError

    def generate_followup_question(self, previous_question: str, user_answer: str, transcript: List[Dict[str, Any]]) -> str:
        raise NotImplementedError

    def generate_feedback(self, role: str, session_details: dict) -> Dict[str, Any]:
        raise NotImplementedError


# --- Helper to Clean JSON from LLM Markdown Output ---
def extract_json(text: str) -> str:
    cleaned = text.strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    return cleaned.strip()


# --- Gemini Provider ---
class GeminiProvider(AIProvider):
    def __init__(self):
        self.api_url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={settings.GEMINI_API_KEY}"

    def _call_gemini(self, prompt: str, schema: Optional[dict] = None) -> str:
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt}
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.3,
                "responseMimeType": "application/json"
            }
        }
        
        try:
            with httpx.Client(timeout=45.0) as client:
                response = client.post(self.api_url, json=payload)
                if response.status_code != 200:
                    print(f"Gemini API error status code {response.status_code}: {response.text}")
                    raise Exception(f"Gemini API returned status code {response.status_code}")
                
                res_data = response.json()
                try:
                    text_out = res_data["candidates"][0]["content"]["parts"][0]["text"]
                    return extract_json(text_out)
                except (KeyError, IndexError) as e:
                    print(f"Failed to parse Gemini response: {res_data}. Error: {e}")
                    raise Exception("Invalid Gemini API response structure")
        except Exception as e:
            print(f"Gemini HTTP connection exception: {e}")
            raise e

    def generate_questions(self, role: str, difficulty: str, question_type: str, resume_details: dict) -> List[Dict[str, Any]]:
        prompt = f"""
You are an expert interviewer. Generate exactly 5 structured interview questions for a candidate applying for the role of '{role}'.
Interview details:
- Difficulty level: {difficulty}
- Question Type Focus: {question_type}

Candidate Resume Context:
- Skills: {', '.join(resume_details.get('skills', []))}
- Education: {resume_details.get('education', '')}
- Experience summary: {resume_details.get('experience', '')}
- Key Projects: {resume_details.get('projects', '')}

Generate a JSON array of exactly 5 interview questions.
Each question should be a JSON object with EXACTLY the following keys:
- "question_text": The interview question.
- "question_type": Should match '{question_type}' or be specialized (e.g. Technical, Behavioral, Resume-based, HR, Project-based).
- "order": Integer from 1 to 5 representing the order.

Ensure the questions are highly technical if the role is technical, and that they directly reference the candidate's skills and projects if the type is 'Resume-based' or 'Project-based'.
Return ONLY the raw JSON array.
"""
        try:
            resp_text = self._call_gemini(prompt)
            data = json.loads(resp_text)
            if isinstance(data, list):
                return data[:5]
            elif isinstance(data, dict) and "questions" in data:
                return data["questions"][:5]
            else:
                raise ValueError("Format is not a list")
        except Exception as e:
            print(f"Fallback to Mock Provider in Gemini generate_questions due to: {e}")
            return MockProvider().generate_questions(role, difficulty, question_type, resume_details)

    def generate_followup_question(self, previous_question: str, user_answer: str, transcript: List[Dict[str, Any]]) -> str:
        prompt = f"""
You are conducting a professional mock interview. You just asked the candidate:
"{previous_question}"

The candidate replied:
"{user_answer}"

Here is the conversation transcript so far:
{json.dumps(transcript)}

Generate a brief, conversational follow-up question. Do not exceed two sentences. The tone must be professional. You can double-check details in their response, ask for elaboration, or transition naturally. Do not give feedback or scores yet.
Return a JSON object with a single key "followup" containing the question text.
"""
        try:
            resp_text = self._call_gemini(prompt)
            data = json.loads(resp_text)
            return data.get("followup", "Can you explain how you would handle that in a production environment?")
        except Exception as e:
            print(f"Fallback in Gemini generate_followup_question due to: {e}")
            return "Could you go into more depth about the technical challenges you faced with that approach?"

    def generate_feedback(self, role: str, session_details: dict) -> Dict[str, Any]:
        prompt = f"""
You are an AI Interview Coach. Analyze the full interview session details and generate a highly professional and detailed feedback report.
Interview details:
- Role: {role}
- Difficulty: {session_details.get('difficulty', 'Medium')}
- Questions & Answers transcript:
{json.dumps(session_details.get('qa_pairs', []))}

Analyze each response for technical accuracy, grammar, and completeness.
Generate a comprehensive JSON report with EXACTLY the following structure:
{{
  "overall_score": 85, (An integer out of 100 representing the total average score)
  "technical_accuracy_score": 82, (0-100)
  "communication_score": 88, (0-100)
  "grammar_score": 90, (0-100)
  "confidence_score": 85, (0-100)
  "role_fit_score": 80, (0-100)
  "strengths": [
    "Identified strength 1",
    "Identified strength 2"
  ],
  "weak_areas": [
    "Identified weakness 1",
    "Identified weakness 2"
  ],
  "missing_keywords": [
    "keyword1",
    "keyword2"
  ],
  "question_evaluations": [
    {{
      "question": "Question text asked",
      "answer": "Answer candidate gave",
      "score": 85, (0-100)
      "grammar_feedback": "Detailed grammar feedback",
      "accuracy_feedback": "Detailed technical correctness analysis",
      "better_answer": "A model sample answer that would score 100%"
    }}
  ],
  "suggested_improvements": [
    "Specific improvement tip 1",
    "Specific improvement tip 2"
  ],
  "recommended_learning_topics": [
    "Topic 1",
    "Topic 2"
  ],
  "recommended_free_resources": [
    {{
      "title": "Resource Title (e.g. MDN Web Docs, freeCodeCamp)",
      "url": "Resource URL (must be valid free URLs, e.g. https://developer.mozilla.org, https://www.freecodecamp.org)"
    }}
  ]
}}
Ensure the response is valid JSON. Return ONLY the JSON object.
"""
        try:
            resp_text = self._call_gemini(prompt)
            return json.loads(resp_text)
        except Exception as e:
            print(f"Fallback to Mock Provider in Gemini generate_feedback due to: {e}")
            return MockProvider().generate_feedback(role, session_details)


# --- Ollama Provider ---
class OllamaProvider(AIProvider):
    def __init__(self):
        self.api_url = f"{settings.OLLAMA_BASE_URL}/api/generate"

    def _call_ollama(self, prompt: str) -> str:
        payload = {
            "model": "llama3",
            "prompt": prompt,
            "stream": False,
            "format": "json"
        }
        try:
            with httpx.Client(timeout=60.0) as client:
                response = client.post(self.api_url, json=payload)
                if response.status_code != 200:
                    raise Exception(f"Ollama API status {response.status_code}")
                res_data = response.json()
                return res_data.get("response", "")
        except Exception as e:
            print(f"Ollama connection error: {e}")
            raise e

    def generate_questions(self, role: str, difficulty: str, question_type: str, resume_details: dict) -> List[Dict[str, Any]]:
        # Map parameters into prompt
        prompt = f"Generate 5 interview questions for a '{role}' role as a JSON array of objects. Keys: question_text, question_type, order. Resume details: {json.dumps(resume_details)}. Level: {difficulty}."
        try:
            resp = self._call_ollama(prompt)
            return json.loads(extract_json(resp))[:5]
        except Exception:
            return MockProvider().generate_questions(role, difficulty, question_type, resume_details)

    def generate_followup_question(self, previous_question: str, user_answer: str, transcript: List[Dict[str, Any]]) -> str:
        prompt = f"Generate a brief followup question to '{user_answer}' in response to '{previous_question}' as JSON {{'followup': '...'}}."
        try:
            resp = self._call_ollama(prompt)
            data = json.loads(extract_json(resp))
            return data.get("followup", "Could you elaborate?")
        except Exception:
            return "Could you expand on that answer?"

    def generate_feedback(self, role: str, session_details: dict) -> Dict[str, Any]:
        prompt = f"Analyze interview transcript and output feedback JSON. Keys: overall_score, technical_accuracy_score, communication_score, grammar_score, confidence_score, role_fit_score, strengths (array), weak_areas (array), missing_keywords (array), question_evaluations (array), suggested_improvements (array), recommended_learning_topics (array), recommended_free_resources (array). Session details: {json.dumps(session_details)}."
        try:
            resp = self._call_ollama(prompt)
            return json.loads(extract_json(resp))
        except Exception:
            return MockProvider().generate_feedback(role, session_details)


# --- Mock Provider ---
# Implements complete high-quality fallback logic for offline/demo operation.
class MockProvider(AIProvider):
    
    MOCK_QUESTIONS = {
        "Frontend Developer": {
            "Technical": [
                "What is the Virtual DOM and how does React use it to optimize rendering performance?",
                "Explain the difference between state and props in React. When would you use one over the other?",
                "How does Javascript's event loop work? Explain the difference between microtasks and macrotasks.",
                "What is CSS Grid and CSS Flexbox? Explain when you would use each system.",
                "What are React Hooks? Can you explain the rules of Hooks and the lifecycle of useEffect?"
            ],
            "HR": [
                "Why do you want to join our team as a Frontend Developer?",
                "Tell me about a time you had a disagreement with a product designer. How did you resolve it?",
                "What are your salary expectations for this role?",
                "Where do you see yourself in 5 years, and how does this Frontend role align with that?",
                "How do you stay up-to-date with the latest frontend technologies and standards?"
            ],
            "Behavioral": [
                "Describe a situation where a web page was loading slowly. How did you diagnose and resolve the performance issue?",
                "Tell me about a challenging project you built. What went wrong and how did you pivot?",
                "How do you handle tight deadlines or shifting project specifications from product managers?",
                "Give an example of a time you went above and beyond to improve the user experience of a product.",
                "Tell me about a time you had to learn a new frontend framework or library quickly. How did you handle it?"
            ]
        },
        "Python Developer": {
            "Technical": [
                "What is the difference between lists and tuples in Python? When is a tuple preferred?",
                "Explain how Python's memory management works. What is the role of the Garbage Collector and GIL?",
                "What are decorators in Python? How do you write a custom decorator to log function runtimes?",
                "What is the difference between synchronous and asynchronous code in Python using asyncio?",
                "Explain Python's generator functions. What is the yield keyword and what are its memory benefits?"
            ],
            "HR": [
                "Why did you choose Python as your primary programming language?",
                "Describe your ideal work environment. Do you prefer working solo or collaboratively?",
                "How do you manage stress when working on critical production bugs?",
                "What makes you a good fit for our backend team?",
                "What are your professional goals for the coming year?"
            ],
            "Behavioral": [
                "Describe a time you had to debug a slow database query. What steps did you take to optimize it?",
                "Tell me about a time you wrote script automation that saved your team significant manual hours.",
                "How do you handle situations where there is a lack of documentation for legacy code you must modify?",
                "Tell me about a time you made a technical mistake in your Python code. How did you fix it and what did you learn?",
                "Describe a project where you collaborated with frontend developers. How did you define the API contracts?"
            ]
        },
        "Data Analyst": {
            "Technical": [
                "What is the difference between inner join, left join, and outer join in SQL?",
                "Explain the difference between a Dimension and a Measure in data analysis models.",
                "How do you handle missing values or outliers in a dataset using Pandas?",
                "What is A/B testing? How do you determine if the results of an A/B test are statistically significant?",
                "Explain how you would write a SQL query to find the second highest salary from an Employee table."
            ],
            "HR": [
                "Why are you passionate about data analytics rather than software engineering?",
                "How do you explain complex statistical insights to non-technical business stakeholders?",
                "How do you organize your work when you have multiple incoming requests for analytics reports?",
                "What motivated you to apply for our Data Analyst position?",
                "Where do you look for feedback to improve your technical presentation skills?"
            ],
            "Behavioral": [
                "Describe a time you uncovered an unexpected business trend from raw data. What impact did it have?",
                "Tell me about a dataset that was extremely messy. How did you go about cleaning and transforming it?",
                "Describe a situation where a stakeholder disputed the accuracy of your report. How did you handle it?",
                "Give an example of a time you automated a recurring data pull. How much time did it save?",
                "Describe a project where you had to use visualization tools like Tableau or PowerBI to tell a story."
            ]
        },
        "HR Interview": {
            "HR": [
                "Tell me about yourself. What are your key professional milestones?",
                "What are your greatest strengths and how do they apply to this role?",
                "What is your greatest weakness, and what steps are you taking to improve?",
                "Why are you leaving your current job?",
                "Why should we hire you over other candidates applying today?"
            ]
        },
        "UPSC Personality Interview": {
            "Technical": [
                "What are the major challenges facing the Indian agricultural sector today, and what policy reforms would you suggest?",
                "How can India balance rapid economic growth with environmental sustainability and carbon emission goals?",
                "Explain the concept of cooperative federalism. How does it manifest in the relationship between the Union and States?",
                "What are the implications of digital transformation (like UPI and digital identity) on rural financial inclusion?",
                "Analyze the geopolitical implications of the Indo-Pacific strategy for India's foreign policy."
            ],
            "HR": [
                "Why do you want to join the civil services instead of a high-paying private sector job?",
                "How will you handle political pressure from local leaders while discharging your official duties?",
                "If you are posted to a highly remote district with low infrastructure, what would be your top three priorities?",
                "What values do you think are most critical for a civil servant in modern India?",
                "How do you evaluate success in public administration?"
            ]
        }
    }

    # Fallback list for general/other roles
    GENERAL_QUESTIONS = [
        "Can you explain your core technical skills and how you've applied them in your most recent projects?",
        "What are the architectural challenges you typically encounter when building scalable applications?",
        "How do you approach learning a new tool or framework when starting a new job?",
        "Describe a time you collaborated with team members to resolve a critical system failure. What was your role?",
        "What are your key criteria for writing clean, maintainable, and well-tested code?"
    ]

    def generate_questions(self, role: str, difficulty: str, question_type: str, resume_details: dict) -> List[Dict[str, Any]]:
        # Look for matching roles, default to Python/Frontend if partial match, else general
        matched_role = None
        for key in self.MOCK_QUESTIONS.keys():
            if key.lower() in role.lower():
                matched_role = key
                break
                
        # Get pool of questions
        pool = []
        if matched_role:
            role_pool = self.MOCK_QUESTIONS[matched_role]
            # Try to match question type
            if question_type in role_pool:
                pool = role_pool[question_type]
            else:
                # Get the first available category or combine them
                for k in role_pool:
                    pool.extend(role_pool[k])
        
        if not pool:
            # Fallback based on resume skills
            skills = resume_details.get("skills", [])
            if any(s.lower() in ["react", "javascript", "typescript", "html", "css"] for s in skills):
                pool = self.MOCK_QUESTIONS["Frontend Developer"]["Technical"]
            elif any(s.lower() in ["python", "django", "flask", "fastapi"] for s in skills):
                pool = self.MOCK_QUESTIONS["Python Developer"]["Technical"]
            else:
                pool = self.GENERAL_QUESTIONS

        # Prepare 5 questions
        selected_questions = []
        # Pad pool if it has less than 5 elements
        while len(pool) < 5:
            pool.extend(self.GENERAL_QUESTIONS)
            
        random.seed(role + difficulty + question_type) # Stable generation
        sampled = random.sample(pool, 5)
        
        # Inject resume context into some questions if resume has relevant projects
        projects = resume_details.get("projects", "")
        skills = resume_details.get("skills", [])
        
        for idx, q_text in enumerate(sampled):
            # Tailor question text
            mod_q = q_text
            if idx == 2 and skills:
                mod_q = f"Since your profile highlights skills like {', '.join(skills[:2])}: {q_text}"
            elif idx == 3 and projects and len(projects) > 10:
                mod_q = f"Reflecting on your projects listed in your resume: {q_text}"
                
            selected_questions.append({
                "question_text": mod_q,
                "question_type": question_type,
                "order": idx + 1
            })
            
        return selected_questions

    def generate_followup_question(self, previous_question: str, user_answer: str, transcript: List[Dict[str, Any]]) -> str:
        # Generate clean human-like followup phrases
        followups = [
            "That makes sense. Can you explain a specific challenge you faced while implementing that approach?",
            "Interesting explanation. How would you handle potential edge cases or scale constraints with that solution?",
            "Thanks for sharing. Could you elaborate on what tools or libraries you'd use to speed up that process?",
            "I see. If you had to explain that concept to a junior developer on your team, how would you simplify it?",
            "Understood. How would you measure or test the success of that strategy in production?"
        ]
        # Return a deterministic selection based on the user's answer length
        idx = len(user_answer) % len(followups)
        return followups[idx]

    def generate_feedback(self, role: str, session_details: dict) -> Dict[str, Any]:
        qa_pairs = session_details.get("qa_pairs", [])
        difficulty = session_details.get("difficulty", "Medium")
        
        # Calculate score dynamically based on user answer lengths (crude simulation of detail)
        # More text = generally higher score, capped between 60 and 95
        evaluations = []
        total_score = 0
        
        for pair in qa_pairs:
            q = pair.get("question", "")
            a = pair.get("answer", "")
            
            # Simple keyword match scoring
            ans_len = len(a.strip())
            word_count = len(a.split())
            
            if ans_len < 10:
                score = random.randint(40, 55)
                grammar = "Response is extremely brief, making it difficult to judge grammatical complexity."
                accuracy = "Incomplete response. Lacks core concepts or technical elaboration requested."
                better = f"A complete response would define the core term, provide a structured example, and discuss trade-offs. For example, when asked: '{q}', a detailed explanation covering technical aspects and architectural patterns is expected."
            elif word_count < 20:
                score = random.randint(60, 75)
                grammar = "Grammar is generally correct, but the sentence structure is simple and lacks detail."
                accuracy = "Identified the primary concept correctly, but failed to explain implementation details or related principles."
                better = f"Yes, that's partially correct. However, to show seniority, you should expand. Explain how it integrates into the software lifecycle, mention best-practices, and provide code/architectural references."
            else:
                score = random.randint(80, 96)
                grammar = "Good grammatical structure with professional phrasing and active verb usage."
                accuracy = "Strong response. Touched upon key keywords and demonstrated clear conceptual understanding."
                better = "Excellent answer. This response is comprehensive and fully answers the question with clean structure."
                
            total_score += score
            evaluations.append({
                "question": q,
                "answer": a,
                "score": score,
                "grammar_feedback": grammar,
                "accuracy_feedback": accuracy,
                "better_answer": better
            })
            
        avg_score = int(total_score / len(qa_pairs)) if qa_pairs else 75
        
        # Determine strengths and weaknesses based on avg_score
        strengths = [
            "Good response structure and professional vocabulary usage.",
            "Demonstrated practical familiarity with core concepts of the role.",
            "Responded directly to prompt constraints without excessive rambling."
        ]
        
        weak_areas = [
            "Could benefit from sharing specific personal examples or past project challenges.",
            "Avoid overly brief definitions; expand on trade-offs and performance characteristics.",
            "Be sure to link your technical answers back to business outcomes or team collaboration."
        ]
        
        missing_keywords = ["Architectural Trade-offs", "Best Practices", "Performance Optimization", "Scalability", "Testing"]
        suggested_improvements = [
            "Practice structuring answers using the STAR method (Situation, Task, Action, Result).",
            "Deepen your understanding of system optimization parameters for your role.",
            "Ensure you outline 'why' you prefer a specific technology rather than just listing its features."
        ]
        
        recommended_learning_topics = [
            f"Advanced System Design for {role}s",
            "Performance Bottlenecks and Debugging Techniques",
            "Clean Code Principles & Coding Best Practices"
        ]
        
        recommended_free_resources = [
            {
                "title": "freeCodeCamp Developer Curriculum",
                "url": "https://www.freecodecamp.org"
            },
            {
                "title": "Roadmap.sh - Developer Roadmaps",
                "url": "https://roadmap.sh"
            },
            {
                "title": "MDN Web Docs",
                "url": "https://developer.mozilla.org"
            }
        ]
        
        return {
            "overall_score": avg_score,
            "technical_accuracy_score": max(50, avg_score - random.randint(2, 6)),
            "communication_score": max(50, avg_score + random.randint(1, 5)),
            "grammar_score": max(50, avg_score + random.randint(2, 8)),
            "confidence_score": max(50, avg_score - random.randint(1, 5)),
            "role_fit_score": max(50, avg_score + random.randint(0, 4)),
            "strengths": strengths,
            "weak_areas": weak_areas,
            "missing_keywords": missing_keywords,
            "question_evaluations": evaluations,
            "suggested_improvements": suggested_improvements,
            "recommended_learning_topics": recommended_learning_topics,
            "recommended_free_resources": recommended_free_resources
        }


# --- Factory Function ---
def get_ai_provider() -> AIProvider:
    provider_type = settings.AI_PROVIDER.lower()
    
    # Check if Gemini key is available. If missing, auto-fallback to mock
    if provider_type == "gemini":
        if not settings.GEMINI_API_KEY or settings.GEMINI_API_KEY.strip() == "":
            print("WARNING: GEMINI_API_KEY environment variable is missing. Falling back to 'mock' provider.")
            return MockProvider()
        return GeminiProvider()
    elif provider_type == "ollama":
        return OllamaProvider()
    else:
        return MockProvider()
