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

    def __init__(
        self,
        retry_after_seconds: int,
        message: str = "Too many attempts. Wait a few minutes, then try again.",
    ) -> None:
        super().__init__(message)
        self.headers = {"Retry-After": str(max(1, retry_after_seconds))}


# ---------------------------------------------------------------- learning paths, tracks (LEARNING_PATHS.md)


class NotInPathError(NotFoundError):
    """The topic exists in the track but not in the learner's personal path."""

    code = "not_in_path"

    def __init__(self, message: str = "This topic isn't part of your learning path.") -> None:
        super().__init__(message)


class PathNotBuiltError(NotFoundError):
    """The learner gets a personal path for this track, but it hasn't been built yet (POST builds it)."""

    code = "path_not_built"

    def __init__(self, message: str = "Your learning path for this track isn't ready yet.") -> None:
        super().__init__(message)


class TrackNotAddedError(ConflictError):
    """The learner hasn't added this track (it isn't one of their tracks)."""

    code = "track_not_added"

    def __init__(self, message: str = "Add this track to start it.") -> None:
        super().__init__(message)


class LastTrackError(ConflictError):
    """Removing the learner's only track."""

    code = "last_track"

    def __init__(
        self, message: str = "Keep at least one track. Add another before removing this one."
    ) -> None:
        super().__init__(message)


class TrackInUseError(ConflictError):
    """Removing a track the learner already has progress in."""

    code = "track_in_use"

    def __init__(
        self,
        message: str = "You've already started this track, so it stays in your list. Your progress is kept.",
    ) -> None:
        super().__init__(message)
