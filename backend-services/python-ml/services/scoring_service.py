"""Semantic Embedding and ATS Scoring Service.

Uses Sentence Transformers to compute dense vector representations of text,
calculates Cosine Similarity for ATS match scoring, and identifies missing skills
between Candidate Resumes and Job Descriptions.
"""

import os
import logging
from typing import List, Union
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from sentence_transformers import SentenceTransformer

logger = logging.getLogger("scoring_service")


class ScoringService:
    """Service to generate dense vector embeddings and calculate semantic similarity."""

    def __init__(self, model_name: str = None):
        # Read model name from env or default to lightweight, fast MiniLM
        self.model_name = (
            model_name or os.getenv("MODEL_NAME") or "all-MiniLM-L6-v2"
        )
        logger.info(f"Loading Sentence Transformer model '{self.model_name}'...")
        self.model = SentenceTransformer(self.model_name)
        logger.info(f"Sentence Transformer model '{self.model_name}' loaded successfully.")

    def generate_embeddings(self, text: Union[str, List[str]]) -> np.ndarray:
        """Converts raw text or a list of text chunks into dense vector embeddings.

        Args:
            text: A single string or list of strings to encode.

        Returns:
            np.ndarray: 1D or 2D numpy array of vector embeddings.
        """
        if not text:
            raise ValueError("Text cannot be empty for embedding generation.")

        embeddings = self.model.encode(
            text,
            convert_to_numpy=True,
            show_progress_bar=False,
            normalize_embeddings=True,
        )
        return embeddings

    def calculate_similarity(
        self,
        resume_emb: np.ndarray,
        jd_emb: np.ndarray,
    ) -> float:
        """Computes the Cosine Similarity between resume and JD embeddings.

        Args:
            resume_emb: Vector embedding of the resume text.
            jd_emb: Vector embedding of the job description text.

        Returns:
            float: ATS Match score scaled to percentage (0.00 to 100.00%).
        """
        # Ensure 2D arrays for scikit-learn cosine_similarity
        r_emb_2d = resume_emb.reshape(1, -1) if resume_emb.ndim == 1 else resume_emb
        j_emb_2d = jd_emb.reshape(1, -1) if jd_emb.ndim == 1 else jd_emb

        raw_similarity = float(cosine_similarity(r_emb_2d, j_emb_2d)[0][0])

        # Clamp between 0.0 and 1.0 (in case of tiny floating point anomalies)
        clamped_score = max(0.0, min(1.0, raw_similarity))

        # Convert to percentage and round to 2 decimal places
        percentage_score = round(clamped_score * 100.0, 2)
        return percentage_score

    def identify_missing_skills(
        self,
        resume_skills: List[str],
        jd_skills: List[str],
    ) -> List[str]:
        """Compares extracted resume skills against JD requirements to find missing skills.

        Args:
            resume_skills: List of skills detected in candidate resume.
            jd_skills: List of skills extracted from Job Description.

        Returns:
            List[str]: Skills present in JD but absent from the candidate's resume.
        """
        # Create normalized lowercase lookup set for resume skills
        resume_skills_lower = {s.strip().lower() for s in resume_skills if s}

        missing: List[str] = []
        for skill in jd_skills:
            clean_skill = skill.strip()
            if clean_skill and clean_skill.lower() not in resume_skills_lower:
                missing.append(clean_skill)

        # Return unique sorted missing skills preserving original casing
        return sorted(list(dict.fromkeys(missing)))


# Singleton instance accessor
_scoring_service_instance: ScoringService = None


def get_scoring_service() -> ScoringService:
    """Returns the singleton ScoringService instance."""
    global _scoring_service_instance
    if _scoring_service_instance is None:
        _scoring_service_instance = ScoringService()
    return _scoring_service_instance
