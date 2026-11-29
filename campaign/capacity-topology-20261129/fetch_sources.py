"""Download only four pinned small inputs; no full dataset or credentials."""
from urllib.request import urlopen
from pathlib import Path
import hashlib
from grid import HERE, INPUTS, REVISION

cache = HERE / '.cache'
cache.mkdir(exist_ok=True)
for name, expected in INPUTS.items():
    p = cache / name.replace('/', '-')
    if p.exists() and hashlib.sha256(p.read_bytes()).hexdigest() == expected:
        continue
    raw = urlopen(f'https://huggingface.co/datasets/microsoft/GridSFM_US_power_grid/resolve/{REVISION}/{name}', timeout=30).read(500001)
    if hashlib.sha256(raw).hexdigest() != expected:
        raise ValueError('Source identity mismatch: ' + name)
    p.write_bytes(raw)
    print(name, len(raw), expected)
