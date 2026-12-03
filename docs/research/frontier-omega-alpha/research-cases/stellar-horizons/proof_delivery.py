"""Replay the registered lossless transfer comparison on the pinned valueless corpus."""
import argparse
from contextlib import closing
import gzip
import hashlib
import json
import lzma
from pathlib import Path
import sqlite3
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent


def require(value, reason):
    if not value:
        raise ValueError(reason)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def inputs(folder, protocol, archive, wheel, checkout):
    raw = (HERE / 'source-measurement.json').read_bytes()
    require(sha(raw) == protocol['source_measurement_sha256'], 'published measurement differs')
    measurement = json.loads(raw)
    wheel_name = 'cryptogenesis_omega-0.1.0-py3-none-any.whl'
    wheel_digest = measurement['sha256']['capacity-final-wheel/' + wheel_name]
    db_digest = measurement['sha256']['capacity-final-proofs.sqlite']
    source = measurement['checked_proof_index']['source']
    verifier = folder / wheel_name
    if archive:
        with archive.open('rb') as stream:
            require(archive.stat().st_size == protocol['archive_bytes'] and
                    hashlib.file_digest(stream, 'sha256').hexdigest() == protocol['archive_sha256'],
                    'select the original corpus matching the registered digest')
        with ZipFile(archive) as opened:
            database = opened.read('results/proofs.sqlite')
            verifier.write_bytes(opened.read('wheel/' + wheel_name))
            for name, field in [('terminal', 'head'), ('historical', 'archived_head')]:
                require(json.loads(opened.read('pins/' + name + '.json')) == measurement[field],
                        'archived checkpoint differs from the published record')
    else:
        packed = (HERE / 'proofs.sqlite.xz').read_bytes()
        require(sha(packed) == '7a119997d6941dbebd01550a7eb622c0f3cba04fb9c9b51545d04de609ef692d', 'compact fixture differs')
        database = lzma.decompress(packed)
        if checkout:
            verifier = folder / 'native-source.zip'
            # Read immutable Git objects, independent of checkout modifications.
            subprocess.run(['git', '-C', str(checkout), 'archive', '--format=zip',
                            '-o', str(verifier), source, 'cryptogenesis', 'sovereign_compute'], check=True)
        else:
            verifier.write_bytes(wheel.read_bytes())
    require(sha(database) == db_digest, 'native proof index differs from the published corpus')
    if checkout:
        identity = {'mode': 'git-source', 'source': source}
    else:
        require(sha(verifier.read_bytes()) == wheel_digest, 'wheel differs from the pinned native verifier')
        identity = {'mode': 'wheel', 'sha256': wheel_digest}
    return database, verifier, measurement, identity


def replay(archive=None, wheel=None, checkout=None):
    protocol = json.loads((HERE / 'transfer-protocol.json').read_bytes())
    with TemporaryDirectory() as temporary:
        folder = Path(temporary)
        database, verifier, measurement, identity = inputs(folder, protocol, archive, wheel, checkout)
        sys.path.insert(0, str(verifier))
        from sovereign_compute import native_sdk
        from cryptogenesis.codec import loads
        require(native_sdk.__file__.startswith(str(verifier) + '/'), 'run in a fresh isolated Python')
        terminal = measurement['head']['state_root']
        earlier = measurement['archived_head']['state_root']
        db = folder / 'proofs.sqlite'
        db.write_bytes(database)
        with closing(sqlite3.connect(db.as_uri() + '?mode=ro&immutable=1', uri=True)) as reader:
            require(reader.execute('PRAGMA integrity_check').fetchall() == [('ok',)], 'database integrity')
            rows = reader.execute('SELECT job, bundle FROM proof ORDER BY job').fetchall()
        require(len(rows) == protocol['cohort'], 'wrong cohort')
        keys = [key for key, _ in rows]
        frames = [b'[' + json.dumps(key).encode('ascii') + b',' + proof + b']\n' for key, proof in rows]
        require(all(frame.count(b'\n') == 1 for frame in frames), 'unexpected proof framing')

        def verify(payload, expected, root=terminal):
            lines = payload.splitlines()
            require(len(lines) == len(expected), 'wrong number of records')
            for line, wanted in zip(lines, expected, strict=True):
                key, proof = loads(line)
                require(key == wanted, 'record order or identity differs from request')
                native_sdk.verify_record_proof(proof, root, 'jobs', wanted)

        def refused(check):
            try:
                check()
            except ValueError:
                return True
            raise ValueError('negative control unexpectedly accepted')

        controls = {
            'missing-item': refused(lambda: verify(frames[0], keys[:2])),
            'swapped-order': refused(lambda: verify(frames[1] + frames[0], keys[:2])),
            'wrong-root': refused(lambda: verify(frames[0], keys[:1], earlier)),
            'wrong-native-job': refused(lambda: native_sdk.verify_record_proof(loads(rows[0][1]), terminal, 'jobs', keys[1])),
        }
        codecs = {
            'gzip-6': (lambda raw: gzip.compress(raw, compresslevel=6, mtime=0), gzip.decompress),
            'xz-6': (lambda raw: lzma.compress(raw, format=lzma.FORMAT_XZ, preset=6), lzma.decompress),
        }
        complete = {}
        observed = {str(n): {} for n in protocol['prefix_lengths']}
        for name, (compress, decompress) in codecs.items():
            entire = compress(database)
            require(decompress(entire) == database, 'complete database failed byte recovery')
            complete[name] = len(entire)
            individuals = [compress(frame) for frame in frames]
            for n in protocol['prefix_lengths']:
                batch = b''.join(frames[:n])
                for arm, encoded in [('separate', b''.join(individuals[:n])), ('batch', compress(batch))]:
                    decoded = decompress(encoded)
                    require(decoded == batch, 'selective delivery failed byte recovery')
                    verify(decoded, keys[:n])
                    observed[str(n)][arm + '-' + name] = len(encoded)
        # Once recovered byte-for-byte, either whole-database encoding yields these exact rows.
        verify(b''.join(frames), keys)
        retain = all(100 * min(observed[str(n)]['batch-' + c] for c in codecs) <=
                     (100 - protocol['peak_credit_percent']) * min(observed[str(n)]['separate-' + c] for c in codecs)
                     for n in (16, 64))
        return {'schema': 'frontier/stellar-horizons/proof-transfer-result-v1',
                'protocol_sha256': sha((HERE / 'transfer-protocol.json').read_bytes()),
                'archive_sha256': protocol['archive_sha256'], 'verifier_identity': identity,
                'complete_database_bytes': len(database), 'complete_index_transfer_bytes': complete,
                'native_frame_count': len(rows), 'native_frame_sha256': sha(b''.join(frames)),
                'selective_transfer_bytes': observed, 'lossless_comparisons': len(observed) * 4 + 2,
                'selective_native_proof_checks': sum(protocol['prefix_lengths']) * 4,
                'recovered_database_native_proof_checks': len(rows), 'negative_controls': controls,
                'batch_retained_for_next_test': retain}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--archive', type=Path, help='Original 53,280,846-byte sponsor-bound corpus ZIP')
    mode.add_argument('--wheel', type=Path, help='Original native verifier wheel, supplied in the offline kit')
    mode.add_argument('--source-checkout', type=Path, help='CRYPTOGENESIS Git checkout containing the exact source commit')
    args = parser.parse_args()
    result = replay(args.archive, args.wheel, args.source_checkout)
    print(json.dumps(result, indent=2, ensure_ascii=False, sort_keys=True))
