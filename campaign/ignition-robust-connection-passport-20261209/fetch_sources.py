"""Fetch only the preregistered public holdout bytes; record identities."""
from pathlib import Path
from urllib.request import Request, urlopen
import hashlib
import json

HERE = Path(__file__).resolve().parent
CACHE = HERE / ".cache"
REVISION = "2d770f48cb79cd8e5eae662a780edcb3ecec6c14"
HOURS = ("00h", "08h", "12h", "20h")
FILES = tuple(f"{hour}/maryland_{kind}.json" for hour in HOURS for kind in ("model", "ac_results"))
MAX_BYTES = 1_500_000

CACHE.mkdir(exist_ok=True)
identities = []
for name in FILES:
    url = f"https://huggingface.co/datasets/microsoft/GridSFM_US_power_grid/resolve/{REVISION}/{name}"
    request = Request(url, headers={"User-Agent": "FRONTIER-Omega-public-engineering/1"})
    with urlopen(request, timeout=60) as response:
        raw = response.read(MAX_BYTES + 1)
        final_url = response.geturl()
    if len(raw) > MAX_BYTES:
        raise ValueError(f"registered input exceeds {MAX_BYTES} bytes: {name}")
    parsed = json.loads(raw)
    if not isinstance(parsed, dict):
        raise ValueError(f"registered input is not a JSON object: {name}")
    output = CACHE / name.replace("/", "-")
    output.write_bytes(raw)
    identities.append({
        "path": name,
        "revision": REVISION,
        "url": url,
        "resolved_url": final_url,
        "bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
    })

(CACHE / "SOURCE-IDENTITIES.json").write_text(json.dumps(identities, indent=2) + "\n")
print(json.dumps({"files": len(identities), "bytes": sum(row["bytes"] for row in identities)}))
