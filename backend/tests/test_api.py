from tests.conftest import MC_COUNT, SHORT_COUNT, pass_assessment


def test_health_reports_whether_ai_is_configured(client):
    health = client.get("/api/health").json()
    assert health["status"] == "ok"
    assert isinstance(health["ai_configured"], bool)
    assert isinstance(health["ai_model"], str)


def assert_locked(res, blocker_title: str) -> None:
    assert res.status_code == 403
    assert res.json() == {
        "code": "locked",
        "detail": f"Complete \u201c{blocker_title}\u201d first to unlock this topic.",
    }


def test_locked_topic_is_fully_locked(client, fake_llm):
    """Product rule (2026-12-16): a locked topic has no lesson, no "mark as read", no quiz or practice.
    It is refused before any AI call and names the topic to complete first."""
    topic = "/api/languages/alpha/topics/second"
    assert client.get(topic).json()["concept"]["unlocked"] is False
    assert_locked(client.get(f"{topic}/lesson"), "First Topic")
    assert_locked(client.post(f"{topic}/lesson/regenerate"), "First Topic")
    assert_locked(client.put(f"{topic}/learned"), "First Topic")
    assert_locked(client.delete(f"{topic}/learned"), "First Topic")
    assert_locked(client.post(f"{topic}/assessments"), "First Topic")
    assert_locked(client.post(f"{topic}/challenges"), "First Topic")
    assert fake_llm.calls == []
    assert client.get(topic).json()["concept"]["learned"] is False


def test_locked_module_names_the_topic_to_complete_in_its_prerequisite(client, fake_llm):
    """Topic "third" sits in a module that waits for "basics": the blocker is the next unpassed topic there."""
    assert_locked(client.get("/api/languages/alpha/topics/third/lesson"), "First Topic")
    pass_assessment(client, "alpha", "first")
    fake_llm.calls.clear()
    assert_locked(client.get("/api/languages/alpha/topics/third/lesson"), "Second Topic")
    assert "lesson" not in fake_llm.calls


def test_unlocking_a_topic_opens_its_lesson_and_mark_as_read(client, fake_llm):
    pass_assessment(client, "alpha", "first")
    topic = "/api/languages/alpha/topics/second"
    assert client.get(f"{topic}/lesson").status_code == 200
    assert fake_llm.calls.count("lesson") == 1
    assert client.post(f"{topic}/lesson/regenerate").status_code == 200
    assert client.put(f"{topic}/learned").status_code == 204
    assert client.get(topic).json()["concept"]["learned"] is True
    assert client.delete(f"{topic}/learned").status_code == 204


# ---------------------------------------------------------------- languages


def test_lists_every_language_folder_equally(client):
    langs = [t for t in client.get("/api/languages").json() if t["kind"] == "language"]
    assert [lang["id"] for lang in langs] == ["alpha", "beta"]
    for lang in langs:
        assert lang["total_topics"] == 3
        assert lang["progress_percent"] == 0
        assert lang["learning_status"] == "not_started"
        assert lang["next_topic"]["topic_id"] == "first"
        assert lang["evaluation"]["overall"] is None
        assert lang["evaluation"]["provisional"]


def test_language_detail(client):
    detail = client.get("/api/languages/alpha").json()
    assert [m["id"] for m in detail["modules"]] == ["basics", "deeper"]
    topics = [t for m in detail["modules"] for t in m["topics"]]
    assert [t["unlocked"] for t in topics] == [True, False, False]
    assert [m["unlocked"] for m in detail["modules"]] == [True, False]
    assert detail["modules"][0]["prerequisites"] == []
    assert detail["modules"][1]["prerequisites"] == [{"id": "basics", "title": "Basics"}]
    assert detail["readiness"]["awaiting_interview"] == 0


def test_unknown_language_and_topic(client):
    assert client.get("/api/languages/nope").status_code == 404
    assert client.get("/api/languages/alpha/topics/nope").status_code == 404


def test_topic_detail_has_neighbours(client):
    t = client.get("/api/languages/alpha/topics/second").json()
    assert t["previous_topic"]["topic_id"] == "first"
    assert t["next_topic"]["topic_id"] == "third"
    assert t["concept"]["status"] == "not_started"


# ---------------------------------------------------------------- lessons and learned


def test_lesson_is_generated_once_then_cached(client, fake_llm):
    first = client.get("/api/languages/alpha/topics/first/lesson").json()
    second = client.get("/api/languages/alpha/topics/first/lesson").json()
    assert first == second == {"content": "## Why it matters\n\nBecause.", "source": "ai"}
    assert fake_llm.calls.count("lesson") == 1
    regenerated = client.post("/api/languages/alpha/topics/first/lesson/regenerate")
    assert regenerated.status_code == 200 and regenerated.json()["source"] == "ai"
    assert fake_llm.calls.count("lesson") == 2


def test_authored_lesson_wins(client, content_dir, fake_llm):
    (content_dir / "alpha" / "lessons").mkdir()
    (content_dir / "alpha" / "lessons" / "first.md").write_text("Hand written.")
    assert client.get("/api/languages/alpha/topics/first/lesson").json() == {
        "content": "Hand written.",
        "source": "authored",
    }
    assert "lesson" not in fake_llm.calls


def test_learned_toggle(client):
    assert client.put("/api/languages/alpha/topics/first/learned").status_code == 204
    assert client.put("/api/languages/alpha/topics/first/learned").status_code == 204  # idempotent
    concept = client.get("/api/languages/alpha/topics/first").json()["concept"]
    assert concept["learned"] and concept["status"] == "learned"
    assert client.get("/api/languages/alpha").json()["learning_status"] == "in_progress"
    assert client.delete("/api/languages/alpha/topics/first/learned").status_code == 204
    assert not client.get("/api/languages/alpha/topics/first").json()["concept"]["learned"]


# ---------------------------------------------------------------- assessments


def test_assessment_hides_answer_keys_until_submitted(client):
    a = client.post("/api/languages/alpha/topics/first/assessments")
    assert a.status_code == 201
    body = a.json()
    assert len(body["questions"]) == MC_COUNT + SHORT_COUNT
    assert body["pass_threshold"] == 90
    for q in body["questions"]:
        assert q["correct_index"] is None and q["explanation"] is None and q["rubric"] is None
    assert client.get(f"/api/assessments/{body['id']}").json()["questions"][0]["correct_index"] is None


def test_assessment_pass_unlocks_next_topic(client):
    assert client.post("/api/languages/alpha/topics/second/assessments").status_code == 403
    res = pass_assessment(client, "alpha", "first")
    assert res["score"] == 100
    assert res["questions"][0]["correct_index"] == 0  # revealed after submit
    assert client.post("/api/languages/alpha/topics/second/assessments").status_code == 201
    summary = client.get("/api/languages/alpha").json()
    assert summary["completed_topics"] == 1
    assert summary["next_topic"]["topic_id"] == "second"
    assert summary["assessment_score"] == 100


def test_assessment_below_threshold_fails(client, fake_llm):
    fake_llm.short_answer_score = 0.5
    a = client.post("/api/languages/alpha/topics/first/assessments").json()
    answers = [0 if q["type"] == "multiple_choice" else "Partly." for q in a["questions"]]
    res = client.post(f"/api/assessments/{a['id']}/submit", json={"answers": answers}).json()
    assert res["score"] == 85.0  # (7 + 3*0.5) / 10
    assert res["passed"] is False
    concept = client.get("/api/languages/alpha/topics/first").json()["concept"]
    assert concept["needs_improvement"] == ["Assessment not passed yet"]
    assert client.post("/api/languages/alpha/topics/second/assessments").status_code == 403


def test_assessment_empty_short_answers_score_zero_without_ai(client, fake_llm):
    a = client.post("/api/languages/alpha/topics/first/assessments").json()
    answers = [0 if q["type"] == "multiple_choice" else "" for q in a["questions"]]
    res = client.post(f"/api/assessments/{a['id']}/submit", json={"answers": answers}).json()
    assert res["score"] == 70.0
    assert "grading" not in fake_llm.calls


def test_assessment_submit_validation(client):
    a = client.post("/api/languages/alpha/topics/first/assessments").json()
    assert client.post(f"/api/assessments/{a['id']}/submit", json={"answers": [0]}).status_code == 422
    pass_assessment_id = a["id"]
    answers = [0 if q["type"] == "multiple_choice" else "x" for q in a["questions"]]
    assert (
        client.post(f"/api/assessments/{pass_assessment_id}/submit", json={"answers": answers}).status_code
        == 200
    )
    assert (
        client.post(f"/api/assessments/{pass_assessment_id}/submit", json={"answers": answers}).status_code
        == 409
    )
    assert client.get("/api/assessments/9999").status_code == 404


def test_assessment_history(client):
    pass_assessment(client, "alpha", "first")
    history = client.get("/api/languages/alpha/topics/first/assessments").json()
    assert len(history) == 1 and history[0]["passed"]


# ---------------------------------------------------------------- challenges


def test_challenge_flow(client):
    c = client.post("/api/languages/alpha/topics/first/challenges")
    assert c.status_code == 201
    c = c.json()
    assert c["challenge"]["function_name"] == "add"
    assert c["challenge"]["solution_explanation"] is None  # hidden until submitted
    url = f"/api/challenges/{c['id']}/submit"
    assert client.post(url, json={"code": "x", "tests_passed": 3, "tests_total": 99}).status_code == 422
    assert client.post(url, json={"code": "x", "tests_passed": 5, "tests_total": 4}).status_code == 422
    done = client.post(
        url, json={"code": "def add(a, b): return a + b", "tests_passed": 3, "tests_total": 4}
    ).json()
    assert done["score"] == 75.0
    assert done["challenge"]["solution_explanation"] == "Return a + b."
    assert client.post(url, json={"code": "x", "tests_passed": 4, "tests_total": 4}).status_code == 409
    coding = client.get("/api/languages/alpha/topics/first").json()["concept"]["coding"]
    assert coding == {"attempts": 1, "latest": 75.0, "best": 75.0, "score": 75.0}
    assert len(client.get("/api/languages/alpha/topics/first/challenges").json()) == 1


def test_challenge_locked_topic(client):
    assert client.post("/api/languages/alpha/topics/third/challenges").status_code == 403


# ---------------------------------------------------------------- interviews


def run_interview(client, lang, topic_ids):
    s = client.post(f"/api/languages/{lang}/interviews", json={"topic_ids": topic_ids})
    assert s.status_code == 201, s.text
    s = s.json()
    while s["status"] == "in_progress":
        s = client.post(f"/api/interviews/{s['id']}/answer", json={"content": "My answer."}).json()
    return s


def test_interview_requires_passed_assessment(client):
    r = client.post("/api/languages/alpha/interviews", json={"topic_ids": ["first"]})
    assert r.status_code == 403


def test_interview_full_flow(client, fake_llm):
    pass_assessment(client, "alpha", "first")
    s = client.post("/api/languages/alpha/interviews", json={"topic_ids": ["first"]}).json()
    assert s["status"] == "in_progress"
    assert s["turns"] == [
        {"role": "interviewer", "content": "Question 1?", "created_at": s["turns"][0]["created_at"]}
    ]
    assert s["max_questions"] == 6

    s = run_interview_from(client, s)
    assert s["status"] == "completed"
    assert s["questions_asked"] == 6
    assert [t["role"] for t in s["turns"]] == ["interviewer", "candidate"] * 6
    ev = s["evaluation"]
    assert ev["overall_score"] == 85.0 and s["score"] == 85.0
    assert ev["readiness"] == "ready"
    assert len(ev["competencies"]) == 7
    assert ev["topic_scores"] == [{"topic_id": "first", "score": 85.0}]
    assert ev["ideal_answers"] and ev["recommendations"]

    concept = client.get("/api/languages/alpha/topics/first").json()["concept"]
    assert concept["status"] == "interview_ready"
    assert concept["interview"]["score"] == 85.0
    assert client.post(f"/api/interviews/{s['id']}/answer", json={"content": "late"}).status_code == 409


def run_interview_from(client, s):
    while s["status"] == "in_progress":
        s = client.post(f"/api/interviews/{s['id']}/answer", json={"content": "My answer."}).json()
    return s


def test_low_interview_score_is_attempted_and_weak(client, fake_llm):
    fake_llm.competency_score = 40
    pass_assessment(client, "alpha", "first")
    s = run_interview(client, "alpha", ["first"])
    assert s["evaluation"]["readiness"] == "not_ready"
    concept = client.get("/api/languages/alpha/topics/first").json()["concept"]
    assert concept["status"] == "interview_attempted"
    assert "Low interview score" in concept["needs_improvement"]


def test_abandoned_interview_does_not_count(client):
    pass_assessment(client, "alpha", "first")
    s = client.post("/api/languages/alpha/interviews", json={"topic_ids": ["first"]}).json()
    client.post(f"/api/interviews/{s['id']}/answer", json={"content": "Hmm."})
    abandoned = client.post(f"/api/interviews/{s['id']}/abandon").json()
    assert abandoned["status"] == "abandoned"
    concept = client.get("/api/languages/alpha/topics/first").json()["concept"]
    assert concept["interview"]["attempts"] == 0
    assert concept["status"] == "assessment_passed"
    detail = client.get("/api/languages/alpha").json()
    assert detail["awaiting_interviews"][0]["topic_id"] == "first"
    interviews_cat = next(c for c in detail["evaluation"]["categories"] if c["category"] == "interviews")
    assert interviews_cat["score"] is None
    assert client.post(f"/api/interviews/{s['id']}/abandon").status_code == 409
    history = client.get("/api/languages/alpha/interviews").json()
    assert [h["status"] for h in history] == ["abandoned"]


def test_repeated_interviews_are_separate_attempts(client, fake_llm):
    pass_assessment(client, "alpha", "first")
    run_interview(client, "alpha", ["first"])
    fake_llm.competency_score = 50
    run_interview(client, "alpha", ["first"])
    history = client.get("/api/languages/alpha/interviews", params={"topic_id": "first"}).json()
    assert [h["score"] for h in history] == [50.0, 85.0]  # newest first
    stats = client.get("/api/languages/alpha/topics/first").json()["concept"]["interview"]
    assert stats["attempts"] == 2 and stats["best"] == 85.0
    assert stats["score"] == round((50 + 0.7 * 85) / 1.7, 1)


def test_multi_concept_interview_scores_each_concept(client):
    pass_assessment(client, "alpha", "first")
    pass_assessment(client, "alpha", "second")
    s = run_interview(client, "alpha", ["first", "second"])
    assert s["max_questions"] == 12
    assert {t["topic_id"]: t["score"] for t in s["evaluation"]["topic_scores"]} == {
        "first": 90.0,
        "second": 50.0,
    }
    assert client.get("/api/languages/alpha/topics/first").json()["concept"]["interview"]["score"] == 90.0
    assert client.get("/api/languages/alpha/topics/second").json()["concept"]["interview"]["score"] == 50.0
    # the history list carries the same per-topic scores, so trends can chart each topic's own score
    (summary,) = client.get("/api/languages/alpha/interviews").json()
    assert summary["topic_scores"] == [
        {"topic_id": "first", "score": 90.0},
        {"topic_id": "second", "score": 50.0},
    ]


def test_continue_retries_after_ai_failure(client, fake_llm):
    pass_assessment(client, "alpha", "first")
    s = client.post("/api/languages/alpha/interviews", json={"topic_ids": ["first"]}).json()
    fake_llm.configured = False
    r = client.post(f"/api/interviews/{s['id']}/answer", json={"content": "Saved answer."})
    assert r.status_code == 503
    s = client.get(f"/api/interviews/{s['id']}").json()
    assert s["turns"][-1] == {**s["turns"][-1], "role": "candidate", "content": "Saved answer."}
    # answering again while waiting for the interviewer is refused
    fake_llm.configured = True
    assert client.post(f"/api/interviews/{s['id']}/answer", json={"content": "x"}).status_code == 409
    s = client.post(f"/api/interviews/{s['id']}/continue").json()
    assert s["turns"][-1]["role"] == "interviewer"
    assert s["questions_asked"] == 2


def test_languages_are_scored_independently(client):
    pass_assessment(client, "alpha", "first")
    run_interview(client, "alpha", ["first"])
    alpha, beta, *_skills = client.get("/api/languages").json()
    assert alpha["evaluation"]["overall"] is not None
    assert beta["evaluation"]["overall"] is None
    assert beta["completed_topics"] == 0
    assert client.post("/api/languages/beta/interviews", json={"topic_ids": ["first"]}).status_code == 403


def test_dashboard_overall_combines_categories(client):
    pass_assessment(client, "alpha", "first")  # assessments: 100
    run_interview(client, "alpha", ["first"])  # interviews: 85
    c = client.post("/api/languages/alpha/topics/first/challenges").json()
    client.post(
        f"/api/challenges/{c['id']}/submit", json={"code": "x", "tests_passed": 2, "tests_total": 4}
    )  # coding: 50
    ev = client.get("/api/languages/alpha/evaluation").json()
    assert ev["overall"] == round(0.35 * 100 + 0.35 * 85 + 0.30 * 50, 1)
    assert ev["provisional"]  # fewer than 3 concepts per category
    assert {c["category"]: c["contribution"] for c in ev["categories"]} == {
        "assessments": 35.0,
        "interviews": round(0.35 * 85, 1),
        "coding": 15.0,
    }


# ---------------------------------------------------------------- mentor and AI errors


def test_mentor_is_language_aware(client, fake_llm):
    r = client.post(
        "/api/languages/alpha/mentor",
        json={"topic_id": "first", "messages": [{"role": "user", "content": "Explain."}]},
    )
    assert r.json() == {"content": "Mentor reply."}
    system = fake_llm.last_messages[0]["content"]
    assert "Alpha" in system and "First Topic" in system and "Beta" not in system


def test_mentor_cross_language_comparison(client, fake_llm):
    client.post(
        "/api/languages/alpha/mentor",
        json={"compare_with": "beta", "messages": [{"role": "user", "content": "Compare."}]},
    )
    system = fake_llm.last_messages[0]["content"]
    assert "compare with Beta" in system


def test_ai_not_configured_returns_503(client, fake_llm):
    fake_llm.configured = False
    r = client.get("/api/languages/alpha/topics/first/lesson")
    assert r.status_code == 503
    assert r.json()["code"] == "ai_not_configured"
