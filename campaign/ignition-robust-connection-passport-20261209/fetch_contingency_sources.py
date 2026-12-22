"""Fetch the two source snapshots that exist, refusing substitutions."""
from pathlib import Path
from urllib.request import Request, urlopen
import hashlib
import json

HERE = Path(__file__).resolve().parent
CACHE = HERE / ".cache"
REVISION = "2d770f48cb79cd8e5eae662a780edcb3ecec6c14"
INPUTS = {
    "04h/maryland_model.json": "378bb05267d9b8e9bdd5bda4e8f4e96c5ae8ce60033b83fc4e2e0d6c26b6d7ed",
    "04h/maryland_ac_results.json": "d3b5d822520dfde8b1b36adcfa28acacabdc9a04cf2201327218ccd4ecda4632",
    "16h/maryland_model.json": "d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410",
    "16h/maryland_ac_results.json": "6f5788e11f85cce4523ab031a0a21bed1a5ce4c9403bc0580deb33ca1363ba06",
}
MAX_BYTES = 1_500_000

CACHE.mkdir(exist_ok=True)
identities = []
for name, expected in INPUTS.items():
    url = f"https://huggingface.co/datasets/microsoft/GridSFM_US_power_grid/resolve/{REVISION}/{name}"
    request = Request(url, headers={"User-Agent": "FRONTIER-Omega-public-engineering/1"})
    with urlopen(request, timeout=60) as response:
        raw = response.read(MAX_BYTES + 1)
        final_url = response.geturl()
    if len(raw) > MAX_BYTES:
        raise ValueError(f"input exceeds bounded size: {name}")
    actual = hashlib.sha256(raw).hexdigest()
    if actual != expected:
        raise ValueError(f"source identity mismatch: {name}: {actual}")
    json.loads(raw)
    (CACHE / name.replace("/", "-")).write_bytes(raw)
    identities.append({
        "path": name,
        "revision": REVISION,
        "url": url,
        "resolved_url": final_url,
        "bytes": len(raw),
        "sha256": actual,
    })

(CACHE / "CONTINGENCY-SOURCE-IDENTITIES.json").write_text(json.dumps(identities, indent=2) + "\n")
print(json.dumps({"files": len(identities), "bytes": sum(row["bytes"] for row in identities)}))
