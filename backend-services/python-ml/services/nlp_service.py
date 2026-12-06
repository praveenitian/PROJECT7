"""NLP Entity Extraction Service for Resume and Job Description processing.

Uses spaCy for Named Entity Recognition (NER) combined with rule-based phrase
matching and curated skill taxonomies to reliably extract skills, education,
and experience details.
"""

import re
import logging
from typing import Dict, List, Set, Any
import spacy

logger = logging.getLogger("nlp_service")

# Curated, multi-domain technology & industry skill dictionary
DEFAULT_SKILL_TAXONOMY: List[str] = [
    # Programming Languages
    "Python", "JavaScript", "TypeScript", "Java", "C++", "C#", "C", "Go", "Golang",
    "Rust", "Ruby", "PHP", "Swift", "Kotlin", "R", "Scala", "Dart", "SQL", "Bash", "Shell",
    # Frontend
    "React", "React.js", "Angular", "Vue", "Vue.js", "Next.js", "Nuxt.js", "Svelte",
    "HTML", "HTML5", "CSS", "CSS3", "Tailwind CSS", "Tailwind", "Bootstrap", "Redux",
    "Sass", "SCSS", "jQuery", "Webpack", "Vite",
    # Backend & Frameworks
    "Node.js", "Express", "Express.js", "FastAPI", "Flask", "Django", "Spring Boot",
    "ASP.NET", "Ruby on Rails", "NestJS", "GraphQL", "REST API", "RESTful APIs",
    "Microservices", "gRPC", "WebSockets", "Celery",
    # Databases & Caching
    "MongoDB", "PostgreSQL", "MySQL", "Redis", "Cassandra", "DynamoDB", "Elasticsearch",
    "SQLite", "Oracle", "Firebase", "Supabase", "Prisma", "Mongoose", "SQLAlchemy",
    # Cloud & DevOps
    "AWS", "Amazon Web Services", "Azure", "GCP", "Google Cloud", "Docker", "Kubernetes",
    "CI/CD", "Jenkins", "GitHub Actions", "Terraform", "Ansible", "Linux", "Nginx",
    "Serverless", "Prometheus", "Grafana", "Helm",
    # AI, ML & Data Science
    "Machine Learning", "Deep Learning", "NLP", "Natural Language Processing",
    "Computer Vision", "PyTorch", "TensorFlow", "Keras", "Scikit-learn", "Pandas",
    "NumPy", "spaCy", "HuggingFace", "Transformers", "LLMs", "LLM", "Generative AI", "GenAI", "Gen-AI",
    "LangChain", "RAG", "OpenCV", "Data Analysis", "Power BI", "Tableau",
    # Tools, Testing & Methodologies
    "Git", "GitHub", "GitLab", "Jira", "Agile", "Scrum", "System Design",
    "Unit Testing", "Jest", "PyTest", "Postman", "Swagger", "Kafka", "RabbitMQ",
]

# Canonical alias mapping to eliminate synonym duplicates and false-positive gaps
SKILL_ALIASES: Dict[str, str] = {
    "React.js": "React",
    "Express.js": "Express",
    "Vue.js": "Vue",
    "GenAI": "Generative AI",
    "Gen-AI": "Generative AI",
    "LLM": "LLMs",
    "LLMs": "LLMs",
    "REST API": "RESTful APIs",
    "HTML5": "HTML",
    "CSS3": "CSS",
    "Tailwind": "Tailwind CSS",
    "Golang": "Go",
    "Amazon Web Services": "AWS",
    "Google Cloud": "GCP",
    "Natural Language Processing": "NLP",
    "SCSS": "Sass",
}

_SKILL_ALIASES_LOWER: Dict[str, str] = {k.lower(): v for k, v in SKILL_ALIASES.items()}


def normalize_skill(skill: str) -> str:
    """Map a skill synonym to its canonical name if an alias exists."""
    clean = skill.strip()
    return _SKILL_ALIASES_LOWER.get(clean.lower(), clean)

# Common educational degree regex patterns
DEGREE_PATTERNS = [
    r"\bB\.?Tech(?:nology)?\b",
    r"\bB\.?E\.?\b",
    r"\bM\.?Tech(?:nology)?\b",
    r"\bM\.?E\.?\b",
    r"\bB\.?S\.?(?:c)?\b",
    r"\bM\.?S\.?(?:c)?\b",
    r"\bBCA\b",
    r"\bMCA\b",
    r"\bMBA\b",
    r"\bPh\.?D\b",
    r"\bBachelor(?:'s)?(?:\s+of\s+[A-Za-z\s]+)?\b",
    r"\bMaster(?:'s)?(?:\s+of\s+[A-Za-z\s]+)?\b",
    r"\bDoctorate\b",
    r"\bDiploma\b",
]

# Experience quantification patterns (e.g. "3 years", "5+ yrs experience")
EXPERIENCE_PATTERNS = [
    r"\b(?:\d+(?:\.\d+)?|\b(?:one|two|three|four|five|six|seven|eight|nine|ten))\s*\+?\s*(?:years?|yrs?)(?:\s+of)?(?:\s+(?:hands-on\s+)?experience)?\b",
    r"\b(?:20\d{2}|19\d{2})\s*(?:-|to)\s*(?:20\d{2}|present|current|now)\b",
]


class NLPService:
    """Core NLP processing service utilizing spaCy and rule-based extractors."""

    def __init__(self, model_name: str = "en_core_web_sm"):
        self.model_name = model_name
        self.nlp = self._load_spacy_model(model_name)
        self.skill_set = set(DEFAULT_SKILL_TAXONOMY)
        self._compiled_skill_patterns = self._compile_skill_patterns(self.skill_set)

    def _load_spacy_model(self, model_name: str):
        """Loads the spaCy model with graceful fallback if not yet downloaded."""
        try:
            logger.info(f"Loading spaCy language model '{model_name}'...")
            return spacy.load(model_name)
        except OSError:
            logger.warning(
                f"Model '{model_name}' not found locally. Attempting automatic download..."
            )
            try:
                spacy.cli.download(model_name)
                return spacy.load(model_name)
            except Exception as exc:
                logger.error(
                    f"Failed to auto-download '{model_name}': {exc}. Falling back to blank 'en' model."
                )
                return spacy.blank("en")

    def _compile_skill_patterns(self, skills: Set[str]) -> List[tuple]:
        """Precompiles regex patterns for skills with proper word boundary escaping."""
        patterns = []
        for skill in skills:
            # Escape regex special characters in skill names like C++, C#, .NET
            escaped = re.escape(skill)
            # Use negative lookbehind/lookahead for alphanumeric to act as word boundary
            pattern = re.compile(rf"(?<![A-Za-z0-9]){escaped}(?![A-Za-z0-9])", re.IGNORECASE)
            patterns.append((pattern, skill))
        return patterns

    def extract_skills(self, text: str) -> List[str]:
        """Extracts technical skills and normalizes aliases to canonical names."""
        detected: Set[str] = set()
        for pattern, skill_name in self._compiled_skill_patterns:
            if pattern.search(text):
                detected.add(normalize_skill(skill_name))
        return sorted(list(detected))

    def extract_education(self, text: str) -> List[str]:
        """Extracts degrees, majors, and academic credentials using regex & spaCy."""
        education_records: Set[str] = set()

        # Step 1: Degree Regex Match
        for line in text.split("\n"):
            clean_line = line.strip()
            if not clean_line:
                continue
            for pattern in DEGREE_PATTERNS:
                if re.search(pattern, clean_line, re.IGNORECASE):
                    # Keep concise line summary (up to 100 chars)
                    summary = clean_line[:120].strip()
                    education_records.add(summary)
                    break

        # Step 2: spaCy ORG entities associated with educational keywords
        if self.nlp:
            doc = self.nlp(text[:4000])  # process first 4k chars where education usually lives
            for ent in doc.ents:
                if ent.label_ == "ORG":
                    name_lower = ent.text.lower()
                    if any(kw in name_lower for kw in ["university", "college", "institute", "school", "academy"]):
                        education_records.add(ent.text.strip())

        return sorted(list(education_records))

    def extract_experience(self, text: str) -> List[str]:
        """Extracts experience phrases, tenures, and career timeline indicators."""
        experience_records: Set[str] = set()

        # Regex search for experience mentions
        for pattern in EXPERIENCE_PATTERNS:
            matches = re.finditer(pattern, text, re.IGNORECASE)
            for match in matches:
                # Capture surrounding context for readability
                start = max(0, match.start() - 15)
                end = min(len(text), match.end() + 25)
                snippet = text[start:end].replace("\n", " ").strip()
                if snippet:
                    experience_records.add(snippet)

        return sorted(list(experience_records))

    def extract_entities(self, text: str) -> Dict[str, Any]:
        """Full extraction pipeline returning structured skills, education, and experience."""
        skills = self.extract_skills(text)
        education = self.extract_education(text)
        experience = self.extract_experience(text)

        return {
            "resume_skills": skills,
            "education": education,
            "experience": experience,
        }


# Singleton instance accessor
_nlp_service_instance: NLPService = None


def get_nlp_service() -> NLPService:
    """Returns the singleton NLPService instance."""
    global _nlp_service_instance
    if _nlp_service_instance is None:
        _nlp_service_instance = NLPService()
    return _nlp_service_instance
