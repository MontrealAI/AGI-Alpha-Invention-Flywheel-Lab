"""Export the retained offer and witnesses without regenerating optimizer choices."""
import argparse
import hashlib
import json
from pathlib import Path

HERE=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument('--output',required=True,type=Path)
args=parser.parse_args()
offer=(HERE/'offer.json').read_text()
witnesses=(HERE/'operator-witnesses.json').read_text()
receipt=json.loads((HERE/'RESULT.json').read_text())
review=json.loads((HERE/'independent/REVIEW.json').read_text())
offer_sha=hashlib.sha256(offer.encode()).hexdigest()
witness_sha=hashlib.sha256(witnesses.encode()).hexdigest()
if offer_sha!=receipt['offer_sha256'] or offer_sha!=review['offer_sha256']:
    raise ValueError('Retained offer is not the reviewed offer.')
for name,expected in review['reviewed_files_sha256'].items():
    if hashlib.sha256((HERE/name).read_bytes()).hexdigest()!=expected:
        raise ValueError('Reviewed subject changed: '+name)
data={'offer_text':offer,'witness_text':witnesses,'offer_sha256':offer_sha,
      'witness_sha256':witness_sha,'summary':{
        'challenge_requests':sum(x['requests']for x in receipt['challenge_set']),
        'challenge_mismatches':sum(len(x['mismatches'])for x in receipt['challenge_set']),
        'malformed_rejections':len(receipt['malformed_rejections']),
        'offer_bytes':receipt['offer_bytes'],'vertices':sum(x['vertices']for x in receipt['support']),
        'source_buses':receipt['source_buses'],'source_active_branches':receipt['source_active_branches'],
        'support_solves':sum(x['support_solves']for x in receipt['support']),
        'independent_requests':review['request_count'],'independent_facets':review['facet_count'],
        'independent_adversarial_rejections':len(review['adversarial_rejections'])}}
text='// SPDX-License-Identifier: MIT\n// Derived facts: Microsoft GridSFM. Source and artifact digests accompany this payload.\n(function(root){\n"use strict";\nconst data='+json.dumps(data,separators=(',',':'))+';\nObject.freeze(data.summary);Object.freeze(data);\nif(typeof module==="object"&&module.exports)module.exports=data;else root.CONNECTION_DISCOVERY_DATA=data;\n})(globalThis);\n'
args.output.write_text(text)
print(json.dumps({'output':str(args.output),'bytes':len(text.encode()),'offer_sha256':offer_sha,'witness_sha256':witness_sha}))
