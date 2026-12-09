"""Register BACKLOG.md issues using the authenticated GitHub CLI."""

import json
import re
import subprocess
import tempfile
from pathlib import Path


def gh(*args):
    result = subprocess.run(["gh", *args], stdout=subprocess.PIPE, text=True)
    if result.returncode:
        raise SystemExit(result.returncode)
    return result.stdout.strip()


repo = "withgoru/vimorium"
backlog = Path(__file__).resolve().parents[1] / "BACKLOG.md"
sections = re.split(r"(?m)^### (V\d+) · ([^\n]+)\n", backlog.read_text(encoding="utf-8"))
pages = gh("api", "--paginate", "--slurp", f"repos/{repo}/issues?state=all&per_page=100")
existing = [item for page in json.loads(pages) for item in page if "pull_request" not in item]
urls = {}
for start in range(1, len(sections), 3):
    code, name, body = sections[start:start + 3]
    title = f"{code} · {name}"
    matches = [item for item in existing if item["title"] in (name, title)
               or item["title"].startswith(f"{code} · ")]
    if len(matches) > 1:
        raise SystemExit(f"{code}에 해당하는 이슈가 여러 개입니다: " + ", ".join(i["html_url"] for i in matches))
    if matches:
        url = matches[0]["html_url"]
    else:
        linked_body = re.sub(r"\bV\d+\b", lambda m: urls.get(m[0], m[0]), body.strip())
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8") as draft:
            draft.write(linked_body + "\n")
            draft.flush()
            url = gh("issue", "create", "--repo", repo, "--title", title, "--body-file", draft.name)
    urls[code] = url
    print(f"{code} {url}", flush=True)
