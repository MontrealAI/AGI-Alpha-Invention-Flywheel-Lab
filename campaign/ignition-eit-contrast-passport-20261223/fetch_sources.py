"""Retrieve only the registered public source bytes and refuse substitutions."""
from pathlib import Path
from urllib.request import Request, urlopen
import hashlib
import json

HERE = Path(__file__).resolve().parent
CACHE = HERE / ".cache"
MAX_FILE_BYTES = 600_000
MAX_TOTAL_BYTES = 2_000_000

manifest = json.loads((HERE / "SOURCE_MANIFEST.json").read_text())
CACHE.mkdir(exist_ok=True)
identities = []
total = 0
for item in manifest["files"]:
    url = (f"https://raw.githubusercontent.com/{item['repository']}/"
           f"{item['commit']}/{item['path']}")
    request = Request(url, headers={"User-Agent": "FRONTIER-Omega-public-engineering/1"})
    with urlopen(request, timeout=60) as response:
        raw = response.read(MAX_FILE_BYTES + 1)
        resolved = response.geturl()
    if len(raw) > MAX_FILE_BYTES:
        raise ValueError("SOURCE_FILE_TOO_LARGE:" + item["local"])
    actual = hashlib.sha256(raw).hexdigest()
    if actual != item["sha256"]:
        raise ValueError("SOURCE_IDENTITY_MISMATCH:" + item["local"])
    total += len(raw)
    if total > MAX_TOTAL_BYTES:
        raise ValueError("SOURCE_TOTAL_TOO_LARGE")
    (CACHE / item["local"]).write_bytes(raw)
    identities.append({"local": item["local"], "url": url, "resolved_url": resolved,
                       "bytes": len(raw), "sha256": actual, "rights": item["rights"]})

(CACHE / "FETCHED_IDENTITIES.json").write_text(json.dumps(identities, indent=2) + "\n")
print(json.dumps({"files": len(identities), "bytes": total}))
