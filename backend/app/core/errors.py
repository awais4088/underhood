"""Domain errors. Services raise these; main.py turns them into HTTP responses."""


class AppError(Exception):
    status_code = 400

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class NotFoundError(AppError):
    status_code = 404


class LockedError(AppError):
    """The user hasn't met the requirement for this action yet (e.g. topic locked)."""

    status_code = 403


class ConflictError(AppError):
    """The action doesn't fit the current state (e.g. answering a finished interview)."""

    status_code = 409


class ValidationError(AppError):
    """The request is well-formed but doesn't match the record (e.g. wrong number of answers)."""

    status_code = 422
