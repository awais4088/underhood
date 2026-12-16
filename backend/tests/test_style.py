"""AI replies read like a person wrote them: no dash punctuation in prose, code left untouched."""

from app.ai.payloads import parse_questions, require_text
from app.ai.style import HUMAN_VOICE, humanize


def test_dashes_used_as_punctuation_become_commas():
    assert humanize("Closures capture variables — not values — by reference.") == (
        "Closures capture variables, not values, by reference."
    )
    assert (
        humanize("The event loop—the heart of Node—runs tasks.")
        == "The event loop, the heart of Node, runs tasks."
    )
    assert humanize("ES3 came in 1999 - a big step.") == "ES3 came in 1999, a big step."


def test_number_ranges_use_to():
    assert humanize("Netscape shipped it 1995–1996.") == "Netscape shipped it 1995 to 1996."


def test_markdown_structure_and_hyphenated_words_are_kept():
    text = "- first item\n  - nested item\n\nA well-known, self-taught dev.\n\n| a | b |\n|---|---|"
    assert humanize(text) == text


def test_code_blocks_and_inline_code_are_never_changed():
    text = "Run `git log --oneline — x` like this:\n```js\nconst y = a — b; // keep\n```\nDone — really."
    assert humanize(text) == (
        "Run `git log --oneline — x` like this:\n```js\nconst y = a — b; // keep\n```\nDone, really."
    )


def test_plain_text_replies_are_humanized():
    assert require_text("  Short answer — yes.  ", "mentor reply") == "Short answer, yes."


def test_quiz_prose_is_humanized_but_code_and_options_are_not():
    data = {
        "questions": [
            {
                "type": "multiple_choice",
                "kind": "concept",
                "prompt": "What does this print — and why?",
                "code": "console.log(1 — 2)",
                "options": ["NaN — always", "-1", "3", "error"],
                "correct_index": 1,
                "explanation": "Subtraction coerces — so it prints -1.",
            }
        ]
    }
    [question] = parse_questions(data, {"concept"})
    assert question["prompt"] == "What does this print, and why?"
    assert question["explanation"] == "Subtraction coerces, so it prints -1."
    assert question["code"] == "console.log(1 — 2)"
    assert question["options"][0] == "NaN — always"


def test_style_rule_is_plain_about_dashes_and_tone():
    assert "Never use dashes as punctuation" in HUMAN_VOICE
    assert "simple everyday words" in HUMAN_VOICE


def test_lessons_stored_before_the_clean_up_are_humanized_when_shown(client, session_factory):
    from app.models import Lesson

    with session_factory() as db:
        db.add(Lesson(language_id="alpha", topic_id="first", content="Old lesson — with a dash.", model="m"))
        db.commit()
    lesson = client.get("/api/languages/alpha/topics/first/lesson").json()
    assert lesson["content"] == "Old lesson, with a dash."


def test_placeholder_code_such_as_the_text_null_means_no_code():
    base = {
        "type": "multiple_choice",
        "kind": "concept",
        "prompt": "Q?",
        "options": ["a", "b"],
        "correct_index": 0,
    }
    for placeholder in ["null", "None", " N/A ", ""]:
        [question] = parse_questions({"questions": [{**base, "code": placeholder}]}, {"concept"})
        assert question["code"] is None
    [question] = parse_questions({"questions": [{**base, "code": "let x = 1"}]}, {"concept"})
    assert question["code"] == "let x = 1"
