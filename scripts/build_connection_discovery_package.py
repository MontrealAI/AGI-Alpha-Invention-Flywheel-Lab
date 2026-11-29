#!/usr/bin/env python3
"""Build the small, deterministic, entirely local connection instrument."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PREFIX = 'CONNECTION-DISCOVERY/'
LAB = 'frontier-omega-alpha/economic-lab/'
OUTPUT = ROOT / 'docs/research' / LAB / 'CONNECTION-DISCOVERY.zip'
MAX_BYTES = 500_000
BROWSER_FILES = (
    'connection-discovery.html', 'connection-discovery-fr.html',
    'connection-discovery.css', 'connection-discovery.js',
    'connection-discovery-core.js', 'connection-discovery-data.js',
    'CONNECTION-DISCOVERY-SOURCE.json', 'capacity-topology-patch.js',
    'connection-observatory.webp',
    'capacity-genesis.html', 'capacity-genesis-fr.html',
    'capacity-genesis.css', 'capacity-genesis.js',
    'capacity-genesis-core.js', 'capacity-genesis-data.js',
    'CAPACITY-GENESIS-SOURCE.json',
)
README = '''CONNECTION DISCOVERY Ω — retained research instrument

START
Extract the ZIP before opening START-HERE.html. Choose English or Français.
The constructor, graph, DC dispatch checker and retained 16:00 AC checks run
locally in a modern browser, including from a file:// address. No account,
server, API or installation is needed. Inputs stay in the tab. Save a checked
construction and the next discovery brief using the page's download buttons.
The source links and full FRONTIER Ω service require an internet connection.

DÉMARRAGE
Décompressez le ZIP, puis ouvrez START-HERE.html. Choisissez Français.
Le constructeur et ses vérifications fonctionnent localement dans un
navigateur moderne, sans compte, serveur, API ni installation. Les données
saisies restent dans cet onglet. Téléchargez la construction vérifiée et le
prochain mandat pour conserver votre travail. Les liens vers les recherches
et le service FRONTIER Ω complet nécessitent une connexion Internet.

EXAMPLES
1,000 MW, original arrangement: approximately 156.092350 MW companion.
1,000 or 1,150 MW, opening link 63 permitted: no companion required.
1,250 MW: requires permitting relocation to connection 20.
These are constructions in the pinned linear DC envelope, not AC capacities.
Independently checked AC points are presented separately on the page.

RESEARCH SCOPE
The source is an approximate public Maryland grid with inferred parameters.
The input demand, source identity and allowed modes are bound to each check.
No physical switching, interconnection permission, N−1 reliability, formal
confidentiality, commercial value or autonomous scientific superiority is
established. Unfavorable sensitivity results and unsupported outages remain
part of the evidence. A useful candidate is not an established fortune.

INTEGRITY AND REPRODUCTION
MANIFEST.json lists every payload file's SHA-256, size and source path.
Optional: run `python3 verify.py` from this extracted directory to check it.
The published atlas-release.json provides the external ZIP hash and exact
site source commit. An internal manifest alone cannot authenticate itself.
The two SOURCE.json files identify inputs, limits and complete reproducible
research campaigns in MontrealAI/AGI-Alpha-Invention-Flywheel-Lab on GitHub.
This archive includes the working browser constructor, source-derived data,
dispatch witnesses and checkers. Regenerating offers from new raw grid data
uses the separately linked campaign and its pinned Python dependencies.

LICENSES
New instrument code: Apache-2.0 (LICENSE.txt).
Microsoft GridSFM source-derived numerical data: MIT (DATASET-LICENSE.txt).
Concept artwork is AI-generated. See NOTICE.txt for attribution and scope.
'''
NOTICE = '''CONNECTION DISCOVERY Ω
Copyright 2026 Vincent Boucher.

The newly authored connection instrument, verification code and packaging
are supplied under the Apache License, Version 2.0, to the extent the
licensor owns or is entitled to license them. See LICENSE.txt.

The source-derived numerical data come from Microsoft GridSFM_US_power_grid,
revision 2d770f48cb79cd8e5eae662a780edcb3ecec6c14. The complete upstream MIT
license is retained in DATASET-LICENSE.txt and the browser data file.
Neither this notice nor the code license relicenses third-party research.

The celestial laboratory image is AI-generated concept artwork, included
for the instrument's presentation. It is not a photograph of infrastructure.
MONTREAL.AI, QUÉBEC.AI and FRONTIER Ω identify the project's origin; no
trademark rights or endorsement of modified distributions are granted.
'''
VERIFY = '''#!/usr/bin/env python3
"""Verify extracted payload against its manifest; authenticity needs an external hash."""
import hashlib, json
from pathlib import Path
root = Path(__file__).resolve().parent
manifest = json.loads((root / 'MANIFEST.json').read_text())
assert manifest['schema'] == 'frontier/connection-instrument-manifest/v1'
for name, record in manifest['files'].items():
    path = (root / name).resolve()
    assert path.is_relative_to(root), 'Unsafe manifest path'
    raw = path.read_bytes()
    assert len(raw) == record['bytes'], 'Length mismatch: ' + name
    assert hashlib.sha256(raw).hexdigest() == record['sha256'], 'Digest mismatch: ' + name
print('Verified', len(manifest['files']), 'payload files. Compare the ZIP hash with the published release for provenance.')
'''


def launcher(relative: str, language: str = 'en') -> bytes:
    """Small navigation pages preserve local My Frontier links in the archive."""
    return f'''<!doctype html>
<html lang="{language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; object-src 'none'"><title>CONNECTION DISCOVERY Ω — Start</title><link rel="stylesheet" href="{relative}connection-discovery.css"></head>
<body><main><section class="section"><p class="eyebrow">FRONTIER Ω · RETAINED RESEARCH INSTRUMENT</p><h1>CONNECTION<br>DISCOVERY Ω</h1><p class="section-lead">Explore a stronger arrangement. Construct and verify your next request.</p><p>Explorez un meilleur arrangement. Construisez et vérifiez votre prochaine demande.</p><div class="actions"><a class="button primary" href="{relative}connection-discovery.html">Open in English →</a><a class="button primary" href="{relative}connection-discovery-fr.html" lang="fr">Ouvrir en français →</a></div><p class="scope">This instrument runs locally. No account or installation. / Cet instrument fonctionne localement, sans compte ni installation.</p><div class="actions"><a href="https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/frontier-omega-alpha/#access">Visit FRONTIER Ω online / Accéder au service en ligne</a></div></section></main></body></html>
'''.encode()


def payload(root: Path = ROOT) -> dict[str, bytes]:
    files = {}
    sources = {}
    source_paths = {LAB + name: 'docs/research/' + LAB + name for name in BROWSER_FILES}
    source_paths.update({
        'LICENSE.txt': 'docs/research/frontier-omega-alpha/economic-lab/LICENSE',
        'DATASET-LICENSE.txt': 'campaign/capacity-genesis-20261129/DATASET-LICENSE.txt',
    })
    for name, source in source_paths.items():
        files[name] = (root / source).read_bytes()
        sources[name] = source
    files.update({
        'START-HERE.html': launcher(LAB),
        'frontier-omega-alpha/index.html': launcher('economic-lab/'),
        'frontier-omega-alpha/fr.html': launcher('economic-lab/', 'fr'),
        'README.txt': README.encode(), 'NOTICE.txt': NOTICE.encode(),
        'verify.py': VERIFY.encode(),
    })
    manifest = {'schema': 'frontier/connection-instrument-manifest/v1',
                'files': {name: {'sha256': hashlib.sha256(raw).hexdigest(),
                                 'bytes': len(raw),
                                 'source': sources.get(name, 'generated by scripts/build_connection_discovery_package.py')}
                          for name, raw in sorted(files.items())}}
    files['MANIFEST.json'] = (json.dumps(manifest, indent=2, ensure_ascii=False) + '\n').encode()
    return files


def build(root: Path = ROOT) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in sorted(payload(root).items()):
            info = zipfile.ZipInfo(PREFIX + name, date_time=(2026, 11, 29, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compresslevel=9)
    result = buffer.getvalue()
    if len(result) > MAX_BYTES:
        raise ValueError(f'Instrument exceeds the published single-file envelope: {len(result)} > {MAX_BYTES}')
    return result


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='require exact retained ZIP bytes')
    parser.add_argument('--output', type=Path, default=OUTPUT)
    args = parser.parse_args()
    raw = build()
    if args.check:
        if args.output.read_bytes() != raw:
            raise SystemExit('Retained instrument is stale. Rebuild it before publication.')
    else:
        args.output.write_bytes(raw)
    print(json.dumps({'path': str(args.output), 'bytes': len(raw), 'sha256': hashlib.sha256(raw).hexdigest(), 'checked': args.check}))


if __name__ == '__main__':
    main()
