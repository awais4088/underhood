"""Domain errors. Services raise these; main.py turns them into HTTP responses.

The message is shown to the learner as is, so write it in plain words: what happened and the one
thing to do next. `code` lets the frontend tell cases apart; keep existing codes stable.
"""


class AppError(Exception):
    status_code = 400
    code = "bad_request"

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message
        self.headers: dict[str, str] | None = None  # extra response headers, e.g. WWW-Authenticate


class NotFoundError(AppError):
    status_code = 404
    code = "not_found"


class LockedError(AppError):
    """The user hasn't met the requirement for this action yet (e.g. topic locked)."""

    status_code = 403
    code = "locked"


class ConflictError(AppError):
    """The action doesn't fit the current state (e.g. answering a finished interview)."""

    status_code = 409
    code = "conflict"


class ValidationError(AppError):
    """The request is well-formed but doesn't match the record (e.g. wrong number of answers)."""

    status_code = 422
    code = "invalid_request"


# ---------------------------------------------------------------- accounts (see docs/AUTH.md)


class AuthRequiredError(AppError):
    """No access token, or one that isn't valid."""

    status_code = 401
    code = "auth_required"

    def __init__(self, message: str = "Please sign in to continue.") -> None:
        super().__init__(message)
        self.headers = {"WWW-Authenticate": "Bearer"}


class TokenExpiredError(AppError):
    """The access token expired; the frontend refreshes it once and retries."""

    status_code = 401
    code = "token_expired"

    def __init__(self, message: str = "Your session expired. Sign in again.") -> None:
        super().__init__(message)
        self.headers = {"WWW-Authenticate": "Bearer"}


class InvalidCredentialsError(AppError):
    status_code = 401
    code = "invalid_credentials"

    def __init__(
        self, message: str = "That email and password don't match. Check them and try again."
    ) -> None:
        super().__init__(message)


class SessionExpiredError(AppError):
    """The refresh cookie is missing, expired or revoked."""

    status_code = 401
    code = "session_expired"

    def __init__(self, message: str = "Your session expired. Sign in again.") -> None:
        super().__init__(message)


class EmailTakenError(AppError):
    status_code = 409
    code = "email_taken"

    def __init__(self, message: str = "An account with this email already exists. Sign in instead.") -> None:
        super().__init__(message)


class TooManyAttemptsError(AppError):
    status_code = 429
    code = "too_many_attempts"

    def __init__(self, retry_after_seconds: int) -> None:
        super().__init__("Too many attempts. Wait a few minutes, then try again.")
        self.headers = {"Retry-After": str(max(1, retry_after_seconds))}
