# 🚀 AI-Based Resume Analyzer and Career Copilot

A microservices-based full-stack AI platform designed to evaluate resumes against Job Descriptions, calculate ATS match scores using NLP vector embeddings, and generate tailored career development roadmaps using Generative AI.

---

## 📚 Project Documentation & Viva Guides
- 📖 **Complete Viva & Implementation Guide (Hinglish)**: [`PROJECT_FLOW_VIVA_GUIDE.md`](./PROJECT_FLOW_VIVA_GUIDE.md)
- 📑 **Microservice API Contracts**: [`API_CONTRACTS.md`](./API_CONTRACTS.md)

---

## 🏛️ System Architecture
- **Frontend**: React.js (`frontend/`) - [Phase 5]
- **API Gateway & DB Handler**: Node.js & Express (`backend-services/node-gateway/`) - [Phase 2 ✅]
- **ML & NLP Engine**: Python FastAPI (`backend-services/python-ml/`) - [Phase 3 ✅]
- **Generative AI**: Google Gemini API - [Phase 4]

---

## ⚡ Quick Start

### 1. Node.js Gateway (Port 5001)
```bash
cd backend-services/node-gateway
npm install
npm run dev
```
Health status: `http://localhost:5001/health`

### 2. Python ML Service (Port 8000)
```bash
cd backend-services/python-ml
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
uvicorn main:app --reload --port 8000
```
Swagger UI: `http://localhost:8000/docs`  
Health status: `http://localhost:8000/api/health`
