"""Turns every error into a JSON response the learner can understand: {"detail": "...", "code": "..."}.

`detail` is plain words (what happened and the one thing to do next) and is shown as is; `code` lets the
frontend tell cases apart (see docs/ARCHITECTURE.md, "Errors"). Technical detail, such as the AI
provider's status and reply, goes to the server log only.
"""

import logging
from collections.abc import Sequence
from typing import Any

from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from app.ai.client import AIError
from app.core.errors import AppError

logger = logging.getLogger(__name__)

INVALID_REQUEST_MESSAGE = "Something in that request didn't look right. Reload the page and try again."
TOO_LONG_MESSAGE = "That's too long. Shorten it, then try again."
EMPTY_MESSAGE = "That's empty. Write something first, then try again."
NOT_FOUND_MESSAGE = "We couldn't find that. Go back and pick it again."
SERVER_ERROR_MESSAGE = "Something went wrong on our side. Try again in a moment."
NOT_FOUND = 404


def _response(
    status_code: int, detail: str, code: str, headers: dict[str, str] | None = None, **extra
) -> JSONResponse:
    return JSONResponse(
        status_code=status_code, content={"detail": detail, "code": code, **extra}, headers=headers
    )


def validation_message(errors: Sequence[Any]) -> str:
    """One friendly sentence for a 422 from request validation. Our own validators raise ValueError
    with a message written for the learner, so that message is used when there is one."""
    for error in errors:
        if error.get("type") == "value_error" and (ctx_error := error.get("ctx", {}).get("error")):
            return str(ctx_error)
    types = {error.get("type", "") for error in errors}
    if types & {"string_too_long", "too_long"}:
        return TOO_LONG_MESSAGE
    if "string_too_short" in types:
        return EMPTY_MESSAGE
    return INVALID_REQUEST_MESSAGE


def add_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def app_error(_: Request, exc: AppError):
        return _response(exc.status_code, exc.message, exc.code, exc.headers)

    @app.exception_handler(AIError)
    async def ai_error(request: Request, exc: AIError):
        logger.warning("AI request failed on %s %s [%s]: %s", request.method, request.url.path, exc.code, exc)
        return _response(exc.status_code, exc.user_message, exc.code)

    @app.exception_handler(RequestValidationError)
    async def request_validation_error(request: Request, exc: RequestValidationError):
        raw_errors = exc.errors()
        # `errors` keeps FastAPI's field-level detail for debugging (without the submitted values); the UI
        # shows `detail`.
        errors = jsonable_encoder(
            [{k: v for k, v in e.items() if k not in ("input", "ctx")} for e in raw_errors]
        )
        logger.info("Rejected request %s %s: %s", request.method, request.url.path, errors)
        return _response(422, validation_message(raw_errors), "invalid_request", errors=errors)

    @app.exception_handler(HTTPException)
    async def http_error(request: Request, exc: HTTPException):
        logger.info("HTTP %s on %s %s: %s", exc.status_code, request.method, request.url.path, exc.detail)
        if exc.status_code == NOT_FOUND:
            return _response(exc.status_code, NOT_FOUND_MESSAGE, "not_found")
        return _response(exc.status_code, INVALID_REQUEST_MESSAGE, "bad_request")

    @app.exception_handler(Exception)
    async def unexpected_error(request: Request, exc: Exception):
        logger.exception("Unexpected error on %s %s", request.method, request.url.path, exc_info=exc)
        return _response(500, SERVER_ERROR_MESSAGE, "server_error")
