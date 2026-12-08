import re
from functools import lru_cache

import httpx

ALLOWED = {"introduction", "description", "distribution", "habitat",
           "distribution and habitat", "ecology"}
BLOCKED = re.compile(
    r"\b(medic|ayurved|treat|cure|remed|heal|disease|therap|drug|pharma|"
    r"toxi|poison|edible|inedible|eaten\b|eat\b|eating\b|food|culinary|cook|"
    r"cuisine|teas?\b)",
    re.IGNORECASE,
)


def clean(text):
    """Keep only sentences without blocked words."""
    sentences = re.split(r"(?<=[.!?])\s+", " ".join(text.split()))
    return " ".join(s for s in sentences if s and not BLOCKED.search(s))


@lru_cache(maxsize=200)
def _fetch(name):
    r = httpx.get(
        "https://en.wikipedia.org/w/api.php",
        params={"action": "query", "format": "json", "formatversion": 2,
                "prop": "extracts", "explaintext": 1, "redirects": 1,
                "exsectionformat": "wiki", "titles": name},
        headers={"User-Agent": "FloraDex/1.0 (student hackathon project)"},
        timeout=10,
    )
    r.raise_for_status()
    page = r.json()["query"]["pages"][0]
    text = page.get("extract")
    if not text:
        return None

    # Split on top-level "== Heading ==" lines
    parts = re.split(r"^==(?!=)\s*(.+?)\s*==\s*$", text, flags=re.MULTILINE)
    pairs = [("Introduction", parts[0])] + list(zip(parts[1::2], parts[2::2]))

    sections = []
    for title, body in pairs:
        if title.lower() not in ALLOWED:
            continue
        body = re.sub(r"^=+.*=+\s*$", "", body, flags=re.MULTILINE)  # sub-headings
        body = clean(body)[:1200]
        if body:
            sections.append({"title": title, "text": body})

    if not sections:
        return None
    title = page["title"].replace(" ", "_")
    return {"sections": sections,
            "source_url": f"https://en.wikipedia.org/wiki/{title}",
            "credit": "Text from Wikipedia, CC BY-SA (filtered and shortened)"}


def wiki_info(name):
    """Returns extra plant info, or None if Wikipedia is unavailable."""
    try:
        return _fetch(name)
    except Exception as e:
        print("Wikipedia error:", e)
        return None