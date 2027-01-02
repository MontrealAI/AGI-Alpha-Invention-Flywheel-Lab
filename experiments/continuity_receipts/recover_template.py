"""Reconstruct the exact upstream template from pinned public HTML, without executing it."""
from hashlib import sha256
from pathlib import Path
import re
import sys
from build import TEMPLATE

def recover(path):
    raw=path.read_bytes()
    if sha256(raw).hexdigest()!='b8c509ba0e35fb528a6efef9a9981c1059d8f0cc1dd99e65198bbe3e13728888':
        raise ValueError('expected #199 hybrid-h7 HTML')
    for name in ('trust','profile'):
        value, = re.findall(rb'<meta name="'+name.encode()+rb'" content="([^"]+)">',raw)
        raw=raw.replace(value,b'@@'+name.upper().encode()+b'@@')
    if sha256(raw).hexdigest()!=TEMPLATE:
        raise ValueError('unrecognized reader')
    return raw

if __name__=='__main__':
    content=recover(Path(sys.argv[1]))
    with Path(sys.argv[2]).open('xb') as out:
        out.write(content)
