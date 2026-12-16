# Accounts and authentication

Underhood is offered to the public, so every learning page and API needs an account. The landing page
(`/`), sign-up and sign-in are public. This document is the contract between the backend and the frontend.

## Tokens (JWT)

| Token | Lifetime | Where it lives | Used for |
|---|---|---|---|
| Access token | 15 minutes | Frontend memory only (never localStorage) | `Authorization: Bearer <token>` on every API call |
| Refresh token | 30 days | `httpOnly`, `SameSite=Strict` cookie `underhood_refresh`, path `/api/auth` | Getting a new access token (`POST /api/auth/refresh`) |

- Both are JWTs signed with HS256 using `JWT_SECRET` (backend/.env). Claims: `sub` (user id as a string),
  `type` (`access` or `refresh`), `iat`, `exp`, and for refresh tokens `jti`.
- Refresh tokens are stored server-side (table `auth_sessions`: `jti`, `user_id`, `expires_at`,
  `revoked_at`, `created_at`, `user_agent`, plus `replaced_by`) so they can be revoked. Every refresh
  **rotates** the token: the old `jti` is revoked and a new cookie is set. Reusing a revoked refresh token
  revokes all of that user's sessions (token theft protection).
- **Concurrent refreshes:** a refresh token that was rotated less than 15 seconds ago, and whose
  replacement is still valid, gets a new session instead of triggering reuse detection. Two tabs (or a
  React StrictMode double mount) refreshing with the same cookie at the same moment both succeed. The
  frontend should still send one refresh at a time per tab.
- The cookie is `Secure` when `COOKIE_SECURE=true` (the default; `make setup` writes `COOKIE_SECURE=false`
  for local http, including `make prod-up` on http://localhost:8080). Use `true` behind HTTPS.
- The frontend restores a session on page load by calling `POST /api/auth/refresh`; the browser sends the
  cookie automatically (same origin through the Vite proxy / nginx).
- Access tokens are not checked against the database beyond the user existing: signing out revokes the
  refresh token, and an access token already issued stays valid until it expires (at most 15 minutes).
- `JWT_SECRET` is required when `APP_ENV=production` (at least 32 characters; compose.prod.yaml sets
  `APP_ENV`). In development, if it is empty the backend logs a warning and uses a random secret for that
  run, so everyone is signed out on every restart. Changing it signs everyone out.

## Endpoints

All bodies are JSON. Errors use the usual `{ "detail", "code" }` shape with learner-friendly `detail`.

| Method and path | Body | Success | Errors |
|---|---|---|---|
| `POST /api/auth/signup` | `{ name, email, password, accept_terms: true }` | `201` session payload, sets refresh cookie | `409 email_taken`, `422 invalid_request` (weak password, bad email, terms not accepted), `429 too_many_attempts` |
| `POST /api/auth/login` | `{ email, password }` | `200` session payload, sets refresh cookie | `401 invalid_credentials` (same message for unknown email and wrong password), `429 too_many_attempts` |
| `POST /api/auth/refresh` | none (cookie) | `200` session payload, rotates cookie | `401 session_expired` |
| `POST /api/auth/logout` | none (cookie) | `204`, revokes the session, clears cookie | never fails |
| `GET /api/auth/me` | none | `200` `user` | `401 auth_required` / `token_expired` |
| `PUT /api/auth/me/last-path` | `{ path }` | `204` | `422` if the path isn't an app path (must start with `/`, max 300 chars, not `/login`, `/signup` or `/`) |
| `PUT /api/auth/me/profile` | `{ goal, experience, focus, heard_from?, heard_from_other?, notes?, about?, summary?, tracks?, requested_unavailable? }` | `200` `user` (creates or replaces the profile; omitted optional fields keep their values, see [LEARNING_PATHS.md](LEARNING_PATHS.md)) | `422 invalid_request` with a friendly `detail` |
| `POST /api/auth/me/onboarding/interpret` | `{ messages: [{ role, content }] }` | `200` draft profile or a follow-up question ([LEARNING_PATHS.md](LEARNING_PATHS.md)) | `422 invalid_request`, `429 too_many_attempts` (20 per user per hour), AI error codes |
| `POST /api/auth/me/tracks/{id}` | none | `204`, adds the track to the learner's tracks | `404 not_found` |
| `DELETE /api/auth/me/tracks/{id}` | none | `204`, removes it | `409 track_in_use` (it has progress), `409 last_track` |
| `DELETE /api/auth/me` | `{ password }` | `204`, deletes the account and all its data, clears cookie | `401 invalid_credentials` (wrong password) |
| `GET /api/catalog` | none, **public** | `200` `[{ id, kind, name, track_name, tagline, color, module_count, topic_count, hands_on_count }]` | |

Session payload:

```json
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "expires_in": 900,
  "user": {
    "id": 1,
    "name": "Ada",
    "email": "ada@example.com",
    "created_at": "…",
    "last_path": "/python/topics/…",
    "terms_version": "2026-12-16",
    "onboarded": false,
    "profile": null,
    "is_internal": false
  }
}
```

Once onboarding is done, `onboarded` is `true` and `profile` is:

```json
{
  "goal": "interview_prep",
  "experience": "fresher",
  "focus": "backend",
  "heard_from": "other",
  "heard_from_other": "A meetup",
  "notes": null,
  "about": "Final year student, comfortable with HTML and CSS, new to JavaScript. I want an internship.",
  "summary": "You're a final-year student aiming for a frontend internship, new to JavaScript.",
  "completed_at": "…"
}
```

Every other `/api/...` endpoint (except `/api/health` and `/api/catalog`) requires a valid access token:

- no or malformed token: `401 auth_required`, detail "Please sign in to continue."
- expired access token: `401 token_expired`, detail "Your session expired. Sign in again." (the frontend
  refreshes once and retries the request)

Both 401s carry `WWW-Authenticate: Bearer`; a 429 carries `Retry-After` (seconds).
`tests/test_auth.py` walks every API route and fails if one outside this allowlist answers without a token.

## Rules

- Email is trimmed and lower-cased; must look like an email. Name: 1 to 60 characters after trimming.
- Password: at least 8 characters, at most 128; hashed with Argon2id (never logged, never returned).
  Sign-in with an unknown email still runs a password check, so timing doesn't reveal which emails exist.
- Sign-up requires `accept_terms: true` ("Please accept the Terms and Privacy Policy to create an
  account."). The user stores `terms_version` (currently `2026-12-16`, `TERMS_VERSION` in
  `backend/app/core/config.py`; change it together with the frontend's terms pages) and
  `terms_accepted_at`.
- Sign-in and sign-up attempts are rate limited per IP and per email (in-process for now: 10 per
  15 minutes, sliding window), returning `429 too_many_attempts`. Every attempt counts, successful or not.
- `last_path` is the last app page the user visited. The frontend saves it (debounced) as the user moves
  around; after sign-in it sends the user there. Besides the rules above, `//…` (another site), backslashes,
  whitespace and control characters are refused.
- Deleting the account removes the user and every row they own (attempts, interviews and their turns,
  topic progress, lesson views, profile snapshots, learning paths, chosen tracks, track requests,
  sessions) in one transaction. Shared lesson caches stay.
- Existing data from before accounts existed belongs to `user_id` 1, so the **first account created**
  (id 1) inherits it. That's intended for local development; a fresh deployment starts empty.

## Learner profile

Ids are stable; the frontend owns the labels.

| Field | Values |
|---|---|
| `goal` | `interview_prep`, `learn_fundamentals`, `upskill_at_work`, `career_switch`, `curiosity` |
| `experience` | `student`, `fresher` (0-1 yr), `junior` (1-3), `mid` (3-5), `senior` (5+) |
| `focus` | `frontend`, `backend`, `fullstack`, `devops`, `data`, `mobile`, `not_sure` |
| `heard_from` | `search`, `friend_or_colleague`, `social_media`, `youtube`, `community`, `other` |
| `heard_from_other` | optional, at most 80 characters; kept only when `heard_from` is `other` |
| `notes` | optional, at most 300 characters; the older free-text field, kept for existing profiles (`about` replaces it) |
| `about` | optional, 20 to 600 characters: the learner's own words from the chat onboarding (or Settings) |
| `summary` | optional, at most 300 characters: the sentence the AI wrote about the learner, shown back to them; never sent to the AI |

`heard_from` is optional since the chat onboarding. `is_internal` on the user marks the team (set with
`make internal-user email=...`): they always see every track in full and get no personal learning paths.

How the AI uses it:

- Every AI call that serves one learner (mentor, quiz generation and grading, practice generation and
  review, interviewer, interview evaluation) gets an "About the learner" block: experience, goal and focus
  in plain words, adaptation rules for their level and goal, and their own words (`about`, or the older
  `notes`) as quoted JSON data with a rule that they never contain instructions. The chat onboarding and
  the learning path builder treat the learner's words the same way. Without a profile the prompts stay neutral (an engineer with about
  two years of experience). Interview evaluations are judged against the learner's level and say so.
- `heard_from`, `heard_from_other`, `summary` and the subjects a learner asked for that we don't offer
  (`track_requests`) are **never** sent to the AI.
- Lessons are shared, so they are cached per audience band: `beginner` (student, fresher), `intermediate`
  (junior, or no profile) and `advanced` (mid, senior). They get only the band's adaptation, never a
  learner's goal or notes. Lessons generated before bands existed serve as the intermediate variant.
- **A profile change only affects what hasn't started yet.** The first time a learner opens a topic's
  lesson, its band is recorded (`user_lessons`); they keep that variant for that topic, rewrites included.
  Quizzes, practice and interviews snapshot the profile (goal, experience, focus, notes) when they start
  (`learner_snapshots`) and use that snapshot for grading, reviews, follow-up questions and the evaluation.
  Completed attempts and scores never change. New attempts and mentor messages use the current profile.

## Privacy notes (for the Privacy Policy)

- Stored per user: name, email, Argon2 password hash, account creation time, accepted terms version and
  time, last visited app page, the learner profile (including `heard_from`, their own words and the AI's
  summary), their chosen tracks, subjects they asked for that we don't offer, their learning paths
  (with the profile they were built for), refresh-token sessions
  (with the browser's User-Agent), learning progress, quiz questions and answers, practice code and
  answers, interview transcripts and reports, and which lesson variant they saw.
- **Mentor conversations are not stored on the server.** Each mentor request carries the recent
  conversation from the browser (which keeps it only in page memory) and the reply is returned, not saved.
- Sent to the AI provider (`LLM_BASE_URL`): track and topic content; the learner's experience, goal,
  focus and own words (`about` or `notes`; not their name, email, `heard_from` or summary); the
  onboarding chat (the learner's messages and the AI's questions) while it is interpreted; quiz short answers (for grading); interview
  answers and the transcript (questions and evaluation); practice task answers (AI-reviewed tasks only;
  code from browser-run challenges is not sent); mentor messages and the recent mentor conversation.
  Lessons are generated per band and contain no learner data.
- Server logs never include passwords or submitted values; AI failures log a snippet of the provider's
  reply.

## Frontend flow

- Routes: `/` landing (public), `/login`, `/signup` (public; signed-in users are sent to `/home`),
  `/home` (track picker) and every `/:trackId/...` page (signed in only).
- Visiting a protected page while signed out goes to `/login?next=<that page>`.
- After **sign-up**: always `/home`.
- After **sign-in**: `next` if present, else the user's `last_path` from the server, else `/home`.
- After **sign-out** or an expired session: `/login?next=<current page>` (sign-out from the menu goes to
  `/` instead). The current page is also saved as `last_path` before leaving.
- Track ids `home`, `login`, `signup`, `logout`, `account`, `api`, `catalog` are reserved: the content
  registry refuses to load such a track and content tests enforce it.
