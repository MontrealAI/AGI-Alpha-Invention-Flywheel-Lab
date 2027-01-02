"""Compose the unchanged Wallet payment-v1 worker with a portable, offline reader."""
import argparse
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
TEMPLATE = '909fc9ef4379b9a80e1f394ee94fc768448ef9cdcfe0f6026ce887352ffd1797'


def build(template):
    raw = template.read_bytes()
    if sha256(raw).hexdigest() != TEMPLATE:
        raise ValueError('expected reviewed Wallet #197 checker-template.html')
    base = raw.decode()
    worker, = re.findall(r"atob\('([A-Za-z0-9+/=]+)'\)", base)
    notices = base.split('<summary>Licences</summary><pre>')[1].split('</pre>')[0]
    doc = (ROOT / 'reader.html').read_text().replace('@@NOTICES@@', notices).replace('@@WORKER@@', worker)
    script = doc.split('<script>')[1].split('</script>')[0].encode()
    return doc.replace('@@SCRIPT@@', b64encode(sha256(script).digest()).decode()).encode()


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('template', type=Path)
    p.add_argument('output', type=Path)
    args = p.parse_args()
    data = build(args.template)
    with args.output.open('xb') as f:
        f.write(data)
    print(sha256(data).hexdigest(), args.output.name)
