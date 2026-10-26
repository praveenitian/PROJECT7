"""Main Application Entrypoint for Resume Analyzer Python ML Microservice.

FastAPI service that provides NLP entity extraction and Sentence Transformer
semantic ATS match scoring for the Resume Analyzer & Career Copilot distributed system.
"""

import os
import logging
from contextlib import asynccontextmanager
from dotenv import load_dotenv
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Load environment variables from .env
load_dotenv()

from api.routes import router as api_router
from services.nlp_service import get_nlp_service
from services.scoring_service import get_scoring_service

# Configure structured logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan event to pre-warm ML models into memory during server startup."""
    logger.info("Initializing Python ML Microservice (Phase 3)...")
    try:
        # Pre-load spaCy NLP pipeline
        logger.info("Pre-warming spaCy NLP model...")
        get_nlp_service()

        # Pre-load Sentence Transformer model
        logger.info("Pre-warming Sentence Transformer embedding model...")
        get_scoring_service()

        logger.info("✅ All ML & NLP models pre-warmed successfully. Ready to accept requests.")
    except Exception as exc:
        logger.error(f"⚠️ Warning: Model pre-warming encountered an issue: {exc}")
        logger.info("The service will attempt on-demand lazy loading upon first request.")

    yield

    logger.info("Shutting down Python ML Microservice...")


# Initialize FastAPI application
app = FastAPI(
    title="Resume Analyzer & Copilot - Python ML Service",
    description=(
        "Microservice responsible for NLP Named Entity Recognition (spaCy) "
        "and ATS semantic similarity vector scoring (Sentence Transformers)."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins for microservice communication
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routes
app.include_router(api_router)


@app.get("/", tags=["Root"])
async def root():
    """Root metadata endpoint."""
    return {
        "service": "AI Resume Analyzer - Python ML Engine",
        "phase": 3,
        "status": "running",
        "endpoints": {
            "health": "/api/health",
            "analyze": "POST /api/analyze",
            "documentation": "/docs",
        },
    }


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global fallback exception handler to return clean JSON error payloads."""
    logger.error(f"Uncaught exception processing {request.method} {request.url}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "error": "InternalMLServiceError",
            "message": str(exc),
        },
    )


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", 8000))
    host = os.getenv("HOST", "0.0.0.0")

    logger.info(f"🚀 Starting Uvicorn server on http://{host}:{port}")
    uvicorn.run("main:app", host=host, port=port, reload=True)
