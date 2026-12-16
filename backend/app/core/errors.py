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
