"""Pydantic models and API schemas for Resume Analyzer ML Service."""

from typing import List, Dict, Any
from pydantic import BaseModel, Field, field_validator


class AnalyzeRequest(BaseModel):
    """Request payload containing resume and job description texts for analysis."""

    resume_text: str = Field(
        ...,
        description="Raw extracted plain text from the candidate's resume.",
        min_length=10,
        examples=[
            "Praveen Meghwal. Full Stack Software Engineer. Skills: Python, FastAPI, Node.js, React, Docker, MongoDB, SQL. Education: B.Tech in Computer Science (2020-2024). Experience: 3 years building scalable backend services."
        ],
    )
    jd_text: str = Field(
        ...,
        description="Target Job Description text provided by the recruiter.",
        min_length=10,
        examples=[
            "We are seeking a Senior Backend Developer proficient in Python, FastAPI, Docker, Kubernetes, AWS, and PostgreSQL with at least 3 years of software engineering experience."
        ],
    )

    @field_validator("resume_text", "jd_text")
    @classmethod
    def validate_non_empty(cls, v: str) -> str:
        stripped = v.strip()
        if not stripped:
            raise ValueError("Input text cannot be empty or pure whitespace.")
        return stripped


class ExtractedEntities(BaseModel):
    """Structured breakdown of entities extracted by spaCy NER and rule-based parser."""

    resume_skills: List[str] = Field(
        default_factory=list,
        description="List of technical and soft skills detected in the resume.",
    )
    education: List[str] = Field(
        default_factory=list,
        description="Educational degrees, certifications, and academic background.",
    )
    experience: List[str] = Field(
        default_factory=list,
        description="Work experience periods, roles, or quantified tenure phrases.",
    )


class AnalyzeResponse(BaseModel):
    """Complete analysis response returned to the Node.js API Gateway."""

    match_score: float = Field(
        ...,
        ge=0.0,
        le=100.0,
        description="Pure Sentence Transformer cosine similarity score between 0.0 and 100.0%",
    )
    ats_score: float = Field(
        ...,
        ge=0.0,
        le=100.0,
        description="Hybrid ATS score combining semantic similarity (60%) and JD skill coverage (40%)",
    )
    extracted_entities: Dict[str, Any] = Field(
        ...,
        description="Entities extracted from resume (resume_skills, education, experience).",
    )
    missing_skills: List[str] = Field(
        default_factory=list,
        description="High-priority skills required by the JD but missing from the resume.",
    )
    jd_skills: List[str] = Field(
        default_factory=list,
        description="All extracted skills detected from the Job Description.",
    )

    model_config = {
        "json_schema_extra": {
            "example": {
                "match_score": 82.45,
                "extracted_entities": {
                    "resume_skills": ["Python", "FastAPI", "Node.js", "React", "Docker", "MongoDB", "SQL"],
                    "education": ["B.Tech in Computer Science"],
                    "experience": ["3 years building scalable backend services"],
                },
                "missing_skills": ["AWS", "Kubernetes", "PostgreSQL"],
                "jd_skills": ["Python", "FastAPI", "Docker", "Kubernetes", "AWS", "PostgreSQL"],
            }
        }
    }
