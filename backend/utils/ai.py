import json
import os
import re

import httpx

from utils.logger import logger

SYSTEM_PROMPT = """You are a todo assistant. Given a short user hint, output JSON only with:
- title: short actionable task title (max 80 chars)
- description: helpful detail (1-3 sentences)
- tags: array of 2-4 short tag strings (e.g. "Python", "Work")
- priority: integer 1 (low), 2 (medium), or 3 (high)

Example input: "learn fastapi orm this weekend"
Example output:
{"title":"Learn FastAPI ORM","description":"Study SQLAlchemy models, sessions, and relationships. Build a small CRUD example.","tags":["Python","FastAPI","Learning"],"priority":2}"""

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta"


def _parse_ai_json(content: str) -> dict:
    content = content.strip()
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", content, re.DOTALL)
        if match:
            return json.loads(match.group())
        raise ValueError("AI returned invalid JSON")


def _normalize_result(data: dict) -> dict:
    tags = data.get("tags") or []
    if isinstance(tags, str):
        tags = [t.strip() for t in tags.split(",") if t.strip()]

    priority = int(data.get("priority", 2))
    if priority not in (1, 2, 3):
        priority = 2

    title = (data.get("title") or "").strip()
    description = (data.get("description") or "").strip()

    if not title:
        raise ValueError("AI did not return a title")

    return {
        "title": title,
        "description": description or None,
        "tags": [str(t).strip() for t in tags if str(t).strip()][:6],
        "priority": priority,
    }


def _gemini_error_message(status_code: int, body: dict) -> str:
    err = body.get("error", {})
    message = err.get("message", "Unknown error")
    if status_code == 429:
        return "Gemini rate limit reached. Wait a minute or try again later."
    if status_code in (401, 403):
        return "Invalid Gemini API key. Check GEMINI_API_KEY in .env"
    return f"Gemini API error: {message}"


async def _generate_with_gemini(hint: str) -> dict:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is not set. Get a free key at https://aistudio.google.com/app/apikey"
        )

    model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
    url = f"{GEMINI_API_BASE}/models/{model}:generateContent"

    payload = {
        "system_instruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"role": "user", "parts": [{"text": hint}]}],
        "generationConfig": {
            "temperature": 0.4,
            "responseMimeType": "application/json",
        },
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.post(
            url,
            params={"key": api_key},
            headers={"Content-Type": "application/json"},
            json=payload,
        )

    if response.status_code != 200:
        try:
            body = response.json()
        except json.JSONDecodeError:
            body = {}
        logger.error("Gemini API error %s: %s", response.status_code, response.text)
        raise ValueError(_gemini_error_message(response.status_code, body))

    body = response.json()  
    try:
        content = body["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError) as e:
        logger.error("Unexpected Gemini response: %s", body)
        raise ValueError("AI returned an unexpected response") from e

    parsed = _parse_ai_json(content)
    return _normalize_result(parsed)


async def generate_todo_from_hint(hint: str) -> dict:
    hint = hint.strip()
    if not hint:
        raise ValueError("Hint cannot be empty")
    if len(hint) > 500:
        raise ValueError("Hint is too long (max 500 characters)")

    return await _generate_with_gemini(hint)
