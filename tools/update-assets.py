"""Update local asset URLs after editing CSS, data or interface JavaScript."""
from hashlib import sha256
from pathlib import Path
import re

root = Path(__file__).resolve().parent.parent
entry = root / "index.html"
html = entry.read_text(encoding="utf-8")
for name in ("styles.css", "data.js", "index.js"):
    version = sha256((root / name).read_bytes()).hexdigest()[:12]
    html, count = re.subn(
        r'((?:href|src)=")' + re.escape(name) + r'(?:\?[^"\s]*)?(")',
        lambda match: match[1] + name + "?v=" + version + match[2],
        html,
    )
    if count != 1:
        raise SystemExit(f"Expected one asset reference: {name}")
entry.write_text(html, encoding="utf-8")
print("Updated CSS and JavaScript versions in index.html")
