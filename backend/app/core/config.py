import logging
import secrets
from functools import lru_cache
from pathlib import Path
from typing import Literal, Self

from pydantic import BaseModel, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
MIN_PRODUCTION_SECRET_CHARS = 32
# Version of the Terms of Service and Privacy Policy that sign-up accepts (stored on the user). Change it
# together with the frontend's terms pages.
TERMS_VERSION = "2026-12-16"

logger = logging.getLogger(__name__)


class ScoringWeights(BaseModel):
    """Weights of the three evaluation categories in a language's overall score."""

    assessments: float = 0.35
    interviews: float = 0.35
    coding: float = 0.30


class Settings(BaseSettings):
    """App settings, read from environment variables or backend/.env."""

    app_name: str = "Underhood"
    # "production" makes JWT_SECRET mandatory (compose.prod.yaml sets it).
    app_env: Literal["development", "production"] = "development"
    api_prefix: str = "/api"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    database_url: str = f"sqlite:///{BACKEND_DIR / 'data' / 'app.db'}"
    content_dir: Path = BACKEND_DIR / "content" / "languages"

    # Any OpenAI-compatible chat completions API: Gemini, Groq, OpenRouter, OpenAI, a local model...
    llm_base_url: str = "https://generativelanguage.googleapis.com/v1beta/openai"
    llm_api_key: str = ""
    llm_model: str = "gemini-2.5-flash"
    llm_timeout_seconds: float = 90.0
    llm_max_retries: int = 2  # extra tries after a rate limit (429) or provider error (5xx)
    llm_retry_backoff_seconds: float = 1.0  # wait before the first retry; doubles on each retry
    llm_max_retry_wait_seconds: float = 60.0  # cap on one wait, even if the provider asks for longer
    # Comma-separated models tried, in order, when LLM_MODEL is rate limited or failing (same provider and
    # key). On Groq each model has its own tokens-per-minute budget, e.g. openai/gpt-oss-20b.
    llm_fallback_models: str = ""
    # Internal users get the best quality: this reasoning effort on LLM_MODEL, and no fallback model.
    llm_internal_reasoning_effort: Literal["low", "medium", "high"] | None = "high"
    # Optional. Reasoning models (e.g. gpt-oss, o-series) spend output tokens on hidden reasoning,
    # which can cut a long reply short: a lower effort and/or a higher output cap prevent that.
    llm_max_output_tokens: int | None = None
    llm_reasoning_effort: Literal["low", "medium", "high"] | None = None

    # Learning rules
    assessment_pass_threshold: float = 90.0  # percent
    assessment_question_count: int = 10
    sequential_unlock: bool = True  # a topic unlocks when the previous topic's assessment is passed

    # Interview rules
    interview_questions_per_concept: int = 6
    interview_max_questions: int = 12  # cap for multi-concept interviews
    interview_ready_threshold: float = 80.0  # percent
    interview_almost_ready_threshold: float = 70.0  # percent; below this an interview is "not ready"

    # Scoring (see docs/SCORING.md)
    scoring_weights: ScoringWeights = Field(default_factory=ScoringWeights)
    scoring_recent_attempts: int = 5  # attempts per concept that count
    scoring_recency_decay: float = 0.7  # weight of each older attempt relative to the next newer one
    scoring_min_concepts_per_category: int = 3  # fewer than this -> overall score is provisional
    weak_area_threshold: float = 70.0  # percent

    # Accounts and sign-in (see docs/AUTH.md)
    jwt_secret: str = ""  # signs access and refresh tokens; required in production
    access_token_minutes: int = 15
    refresh_token_days: int = 30
    cookie_secure: bool = True  # set COOKIE_SECURE=false only for local http
    auth_rate_limit_attempts: int = 10  # sign-in and sign-up attempts per IP and per email...
    auth_rate_limit_window_seconds: int = 900  # ...in this sliding window
    # Chat onboarding (AI calls), per user (docs/LEARNING_PATHS.md)
    onboarding_rate_limit_attempts: int = 20
    onboarding_rate_limit_window_seconds: int = 3600

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env", env_file_encoding="utf-8", env_nested_delimiter="__"
    )

    @model_validator(mode="after")
    def _require_or_generate_jwt_secret(self) -> Self:
        if self.app_env == "production":
            if len(self.jwt_secret) < MIN_PRODUCTION_SECRET_CHARS:
                raise ValueError(
                    f"JWT_SECRET must be set to at least {MIN_PRODUCTION_SECRET_CHARS} random characters in "
                    "production. Generate one with:\n"
                    "  python3 -c 'import secrets;print(secrets.token_urlsafe(48))'"
                )
        elif not self.jwt_secret:
            logger.warning(
                "JWT_SECRET is not set: using a random one for this run, so everyone is signed out on "
                "every restart. Set JWT_SECRET in backend/.env (`make setup` does it for new installs)."
            )
            self.jwt_secret = secrets.token_urlsafe(48)
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
