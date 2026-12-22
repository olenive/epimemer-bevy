"""Pack the computing tour for sharing or serving alongside Bevy."""

import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def render(*, bundled=False):
    story = json.loads((HERE / "story.json").read_text(encoding="utf-8"))
    payload = json.dumps(story, ensure_ascii=False).replace("<", r"\u003c")
    page = (
        (HERE / "page.html")
        .read_text(encoding="utf-8")
        .replace("{{style}}", (HERE / "style.css").read_text(encoding="utf-8"))
        .replace("{{script}}", (HERE / "tour.js").read_text(encoding="utf-8"))
        .replace("{{story}}", payload)
    )
    if bundled:
        page = page.replace("<head>", '<head><meta name="bevy-bundle" content="1">')
    licence = (HERE.parent / "LICENSE-MIT").read_text(encoding="utf-8")
    return f"{page}\n<!--\n{licence}-->\n"


if __name__ == "__main__":
    staging = os.getenv("TRUNK_STAGING_DIR")
    directory = Path(staging) if staging else HERE.parent / "dist"
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else directory / "tour.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(render(bundled=bool(staging)), encoding="utf-8")
    print(f"Built {target}")
