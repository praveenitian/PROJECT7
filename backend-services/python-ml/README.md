# 🧠 Python FastAPI Machine Learning Service (Phase 3)

This service serves as the **Core NLP and ML Engine** of the **AI-Based Resume Analyzer and Career Copilot** distributed system.

---

## 🏗️ Architecture & Responsibilities
- **Framework**: FastAPI (High performance, async-ready Python framework)
- **NLP Entity Extractor**: **spaCy** (`en_core_web_sm`) + Rule-based phrase & skill matching
- **Semantic Embeddings**: **Sentence Transformers** (`all-MiniLM-L6-v2`)
- **Scoring**: **Cosine Similarity** via `scikit-learn` scaled to a 0–100% ATS Match Score
- **Gap Analysis**: Automated `missing_skills` detection between Candidate Resume and Recruiter JD

---

## 📁 Directory Structure
```
backend-services/python-ml/
├── api/
│   ├── __init__.py
│   └── routes.py             # POST /api/analyze & GET /api/health
├── models/
│   ├── __init__.py
│   └── schemas.py            # Pydantic schemas (AnalyzeRequest, AnalyzeResponse)
├── services/
│   ├── __init__.py
│   ├── nlp_service.py        # spaCy NER + multi-domain skill taxonomy parser
│   └── scoring_service.py    # Sentence Transformers embedding + Cosine Similarity
├── .env                      # Service configuration (PORT, MODEL_NAME)
├── main.py                   # FastAPI app entrypoint with model pre-warming lifespan
├── requirements.txt          # Production dependencies
└── README.md                 # Setup & testing guide
```

---

## ⚡ Setup & Installation

### Step 1: Create and activate virtual environment
```bash
cd backend-services/python-ml

# Create virtual environment
python3 -m venv venv

# Activate virtual environment
# On macOS / Linux:
source venv/bin/activate

# On Windows:
# venv\Scripts\activate
```

### Step 2: Install dependencies
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

### Step 3: Download spaCy English Language Model
```bash
python -m spacy download en_core_web_sm
```
*(Note: If you skip this, `nlp_service.py` is programmed to automatically attempt downloading it on first run).*

### Step 4: Run the Service
```bash
# Using uvicorn directly
uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# Or running main.py
python main.py
```

Server runs on: **`http://localhost:8000`**  
Interactive Swagger API Docs: **`http://localhost:8000/docs`**

---

## 🧪 Testing the API

### 1. Health Check
```bash
curl -X GET http://localhost:8000/api/health
```
Response:
```json
{
  "status": "healthy",
  "service": "python-ml",
  "phase": 3,
  "engine": "FastAPI + spaCy + Sentence Transformers"
}
```

### 2. Analyze Resume vs JD
```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "resume_text": "Praveen Meghwal. Senior Software Engineer with 3 years experience. Skilled in Python, FastAPI, Node.js, React, Docker, MongoDB, and SQL. Education: B.Tech in Computer Science.",
    "jd_text": "Looking for a Backend Developer proficient in Python, FastAPI, Docker, Kubernetes, AWS, and PostgreSQL with at least 3 years experience."
  }'
```
Response:
```json
{
  "match_score": 83.12,
  "extracted_entities": {
    "resume_skills": ["Docker", "FastAPI", "MongoDB", "Node.js", "Python", "React", "SQL"],
    "education": ["B.Tech in Computer Science"],
    "experience": ["3 years experience"]
  },
  "missing_skills": ["AWS", "Kubernetes", "PostgreSQL"],
  "jd_skills": ["AWS", "Docker", "FastAPI", "Kubernetes", "PostgreSQL", "Python"]
}
```
