"""FastAPI Router for ML analysis endpoints."""

import logging
from fastapi import APIRouter, HTTPException, status, Depends

from models.schemas import AnalyzeRequest, AnalyzeResponse
from services.nlp_service import NLPService, get_nlp_service
from services.scoring_service import ScoringService, get_scoring_service

logger = logging.getLogger("api_routes")

router = APIRouter(prefix="/api", tags=["Resume & JD Analysis"])


@router.post(
    "/analyze",
    response_model=AnalyzeResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze Resume against Job Description",
    description=(
        "Performs full NLP parsing on both resume and job description texts, "
        "extracts skills, education, and experience, calculates semantic similarity "
        "ATS match score using Sentence Transformers, and identifies missing skills."
    ),
)
async def analyze_resume(
    payload: AnalyzeRequest,
    nlp_service: NLPService = Depends(get_nlp_service),
    scoring_service: ScoringService = Depends(get_scoring_service),
) -> AnalyzeResponse:
    """Orchestrates NLP entity extraction and ATS scoring."""
    try:
        resume_text = payload.resume_text.strip()
        jd_text = payload.jd_text.strip()

        # Guard against empty/trivial inputs
        if len(resume_text) < 10:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Resume text is too short to perform meaningful NLP analysis.",
            )
        if len(jd_text) < 10:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Job description text is too short to perform meaningful comparison.",
            )

        logger.info(
            f"Starting analysis. Resume length: {len(resume_text)} chars, JD length: {len(jd_text)} chars."
        )

        # 1. Extract entities from resume (Skills, Education, Experience)
        resume_entities = nlp_service.extract_entities(resume_text)
        resume_skills = resume_entities.get("resume_skills", [])

        # 2. Extract skills from Job Description
        jd_skills = nlp_service.extract_skills(jd_text)

        # 3. Generate dense vector embeddings using Sentence Transformers
        try:
            resume_embedding = scoring_service.generate_embeddings(resume_text)
            jd_embedding = scoring_service.generate_embeddings(jd_text)
        except Exception as emb_err:
            logger.error(f"Embedding generation failed: {emb_err}", exc_info=True)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to generate embeddings for semantic comparison: {str(emb_err)}",
            )

        # 4. Compute Cosine Similarity (Semantic Match Score: 0.0 - 100.0%)
        match_score = scoring_service.calculate_similarity(
            resume_emb=resume_embedding,
            jd_emb=jd_embedding,
        )

        # 5. Compute Hybrid ATS Score (60% Semantic Similarity + 40% JD Skill Coverage)
        ats_score = scoring_service.calculate_ats_score(
            match_score=match_score,
            resume_skills=resume_skills,
            jd_skills=jd_skills,
        )

        # 6. Identify missing skills required by the JD
        missing_skills = scoring_service.identify_missing_skills(
            resume_skills=resume_skills,
            jd_skills=jd_skills,
        )

        logger.info(
            f"Analysis complete. Semantic Match: {match_score}%, ATS Score: {ats_score}%, Missing Skills Count: {len(missing_skills)}"
        )

        return AnalyzeResponse(
            match_score=match_score,
            ats_score=ats_score,
            extracted_entities=resume_entities,
            missing_skills=missing_skills,
            jd_skills=jd_skills,
        )

    except HTTPException:
        # Re-raise explicit HTTP exceptions
        raise
    except Exception as exc:
        logger.error(f"Unexpected error in /api/analyze: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred while processing the analysis: {str(exc)}",
        )


@router.get(
    "/health",
    status_code=status.HTTP_200_OK,
    summary="Service Health Check",
    description="Check the operational health and readiness of the Python ML service.",
)
async def health_check():
    """Health check endpoint for liveness and readiness probes."""
    return {
        "status": "healthy",
        "service": "python-ml",
        "phase": 3,
        "engine": "FastAPI + spaCy + Sentence Transformers",
    }
