#!/usr/bin/env python3
"""Fresh primary-metadata checks for the existing versioned public watch.

This projection is source availability, not a claim that a paper was reproduced,
an opportunity was qualified, or a market changed at the time of this check.
It is staged by the existing hourly Pages job and bound to its release manifest.
"""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone
from hashlib import sha256
import json
import re
from urllib.error import HTTPError
from urllib.parse import quote

import frontier_public_watch as watch

SCHEMA = 'frontier-omega-alpha/terminal-feed-v1'
ASSET = 'frontier-feed.json'
# A transport safeguard for this selected-reference projection, not a limit on discovery.
MAX_BYTES = 500_000
ASSETS = (
    'frontier-terminal.mjs', 'frontier-terminal-core.mjs',
    'frontier-source-discovery.mjs',
    'frontier-terminal-editorial.mjs', 'frontier-terminal.css',
    'frontier-morning.mjs', 'frontier-morning-core.mjs', 'frontier-morning.css',
    'frontier-economy.mjs', 'frontier-economy-core.mjs',
    'frontier-economy-editorial.mjs', 'frontier-economy.css',
    'opportunity-portfolio-core.mjs', 'opportunity-portfolio.mjs',
    'frontier-mission.mjs', 'frontier-mission-ui.mjs',
    'frontier-retained-instruments.mjs', 'frontier-instrument-workspace.mjs', 'frontier-mission-instruments.mjs',
    'frontier-artifact-exchange.mjs', 'foundry-core.mjs', 'harness-engine.js',
    'outcome-receipt.mjs', 'economic-workspace.mjs',
    'research-cases/flexible-compute-discovery.en.json',
    'research-cases/flexible-compute-discovery.fr.json',
    'experience-visuals/terminal-observatory.webp',
)
REFRESH = {'scheduled_minutes': 60, 'browser_poll_seconds': 60, 'continuous': False}
SHA = re.compile(r'[0-9a-f]{40}', re.ASCII)
STAMP = re.compile(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z', re.ASCII)
METADATA = ('title', 'source_published_at', 'source_published_precision', 'primary_sha256')


def canonical_json(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')) + '\n').encode()


def utc_now():
    return datetime.now(timezone.utc)


def timestamp(value):
    if not isinstance(value, datetime) or value.tzinfo is None:
        raise ValueError('A source check needs an actual timezone-aware clock')
    return value.astimezone(timezone.utc).isoformat(timespec='seconds').replace('+00:00', 'Z')


def valid_timestamp(value):
    if not isinstance(value, str) or not STAMP.fullmatch(value):
        return False
    try:
        return timestamp(datetime.fromisoformat(value)) == value
    except ValueError:
        return False


def source_url(source, version):
    if source == 'arxiv':
        return 'https://arxiv.org/abs/' + version
    return f'https://github.com/{watch.SOURCES[source]}/releases/tag/{quote(version, safe="")}'


def selection(revisions, head):
    """Keep the last valid inbox and expose a rejected latest revision explicitly."""
    selected, first_seen = {}, {}
    receipt = {'head_commit': head, 'selected_commit': None, 'observed_at': None,
               'status': 'unavailable', 'rejected_revisions': 0}
    for commit, observed, raw in revisions:
        try:
            inbox = watch.parse_inbox(raw)
        except (ValueError, TypeError, RecursionError):
            receipt['status'] = 'retained' if selected else 'unavailable'
            receipt['rejected_revisions'] += 1
            continue
        selected = inbox
        receipt.update(selected_commit=commit, observed_at=observed, status='current')
        for items in inbox.values():
            for identity, item in items.items():
                first_seen.setdefault((identity, item['ref']), (commit, observed))
    return selected, first_seen, receipt


def retained_metadata(identity, item, references, previous):
    """Reuse exact-version facts without manufacturing their missing retrieval time."""
    key = item['source'] + ':' + item['ref']
    for row in (previous or {}).get('records', []):
        if row['id'] == key and row['metadata_status'] != 'missing':
            return {**{field: row[field] for field in METADATA},
                    'source_fetched_at': row['source_fetched_at']}
    for row in reversed(references.get(identity, [])):
        if row.get('source_version') == item['ref']:
            # The historical Atlas records a source day and Git intake time;
            # neither is an observed HTTP retrieval time.
            return {'title': row['title'], 'source_published_at': row['source_date'],
                    'source_published_precision': 'day', 'primary_sha256': row['primary_sha256'],
                    'source_fetched_at': None}
    return {**dict.fromkeys(METADATA), 'source_fetched_at': None}


def probe(row, item, request, clock):
    result = dict(row)
    try:
        metadata = watch.evidence_metadata(item, request)
        checked = timestamp(clock())
        published = metadata['source_published_at']
        if (metadata['source_published_precision'] == 'day' and published > checked[:10]
                or metadata['source_published_precision'] == 'second' and published > checked):
            raise ValueError('Source publication time is later than this check')
    except (OSError, ValueError, KeyError, TypeError, AttributeError, RecursionError) as error:
        result.update(source_status='unavailable' if isinstance(error, OSError) else 'invalid',
                      metadata_status='retained' if result['title'] is not None else 'missing',
                      source_checked_at=timestamp(clock()),
                      error={'kind': 'upstream-unavailable' if isinstance(error, OSError) else 'invalid-primary-metadata',
                             'http_status': error.code if isinstance(error, HTTPError) else None})
        return result
    result.update({field: metadata[field] for field in METADATA})
    result.update(source_status='available', metadata_status='current',
                  source_checked_at=checked, source_fetched_at=checked, error=None)
    return result


def prepare(revisions, references, ledger, holds, *, revision, run, head,
            request=watch.fetch, previous=None, clock=utc_now):
    selected, first_seen, intake = selection(revisions, head)
    if previous is not None:
        validate(previous)
    atlas_ids = {identity: entry['id'] for entry in ledger['records'] for identity in entry['sources']}
    jobs, seen, held = [], set(), 0
    for stream, items in selected.items():
        for identity, item in items.items():
            if identity in seen:
                continue
            seen.add(identity)
            if sha256(identity.encode()).hexdigest() in holds:
                held += 1
                continue
            commit, observed = first_seen[(identity, item['ref'])]
            row = {'id': item['source'] + ':' + item['ref'], 'identity': identity,
                   'source': item['source'], 'source_version': item['ref'], 'stream': stream,
                   'decision': item['decision'], 'url': source_url(item['source'], item['ref']),
                   'publisher_commit': commit, 'intake_observed_at': observed,
                   'atlas_record_id': atlas_ids.get(identity),
                   **retained_metadata(identity, item, references, previous)}
            jobs.append((row, item))
    # Modest network concurrency shares public-source capacity; every selected
    # reference is checked. The existing inbox, not this worker count, selects it.
    with ThreadPoolExecutor(max_workers=4) as pool:
        pending = [pool.submit(probe, row, item, request, clock) for row, item in jobs]
        records = [future.result() for future in pending]
    records.sort(key=lambda row: (row['source_published_at'] or '', row['intake_observed_at'], row['id']), reverse=True)
    counts = {key: sum(row['source_status'] == key for row in records)
              for key in ('available', 'unavailable', 'invalid')}
    counts.update(selected=len(records), held=held)
    status = ('empty' if not records else 'complete') if intake['status'] == 'current' else 'unavailable'
    if records and counts['available'] != len(records):
        status = 'partial' if counts['available'] else 'unavailable'
    elif records and intake['status'] != 'current':
        status = 'partial'
    result = {'schema': SCHEMA, 'checked_at': timestamp(clock()),
              'source_commit': revision, 'workflow_run': run, 'inbox': intake,
              'status': status, 'counts': counts, 'refresh': REFRESH,
              'scope': 'Exact versions selected by the public watch; fresh primary metadata checks, not reproduced findings or qualified opportunities.',
              'records': records}
    validate(result)
    return result


def validate(value):
    """Fail closed on mixed releases, invented times and inconsistent health."""
    if (not isinstance(value, dict) or value.get('schema') != SCHEMA
            or not isinstance(value.get('source_commit'), str) or not SHA.fullmatch(value['source_commit'])
            or not isinstance(value.get('workflow_run'), str) or not value['workflow_run'].isdecimal()
            or not valid_timestamp(value.get('checked_at')) or value.get('refresh') != REFRESH
            or not isinstance(value.get('records'), list)):
        raise ValueError('Invalid terminal source snapshot')
    intake = value.get('inbox', {})
    if (not isinstance(intake, dict) or not isinstance(intake.get('head_commit'), str)
            or not SHA.fullmatch(intake['head_commit']) or intake.get('status') not in ('current', 'retained', 'unavailable')
            or type(intake.get('rejected_revisions')) is not int or intake['rejected_revisions'] < 0):
        raise ValueError('Invalid terminal intake receipt')
    if intake['selected_commit'] is not None:
        if (not isinstance(intake['selected_commit'], str) or not SHA.fullmatch(intake['selected_commit'])
                or not valid_timestamp(intake.get('observed_at')) or intake['observed_at'] > value['checked_at']):
            raise ValueError('Invalid selected intake time')
    elif intake['status'] != 'unavailable' or intake['observed_at'] is not None:
        raise ValueError('Missing selected intake receipt')
    seen = set()
    for row in value['records']:
        if not isinstance(row, dict):
            raise ValueError('Invalid terminal source record')
        source, version = row['source'], row['source_version']
        item = {'source': source, 'ref': version, 'decision': row['decision']}
        parsed = watch.parse_inbox(canonical_json({'schema': watch.SCHEMA,
            'living-possibility-watch': [item], 'possible-now': []}))['living-possibility-watch']
        identity = next(iter(parsed))
        if (row['id'] != source + ':' + version or row['id'] in seen or row['identity'] != identity
                or row['url'] != source_url(source, version) or row['stream'] not in watch.STREAMS
                or not isinstance(row['publisher_commit'], str) or not SHA.fullmatch(row['publisher_commit'])
                or not valid_timestamp(row['intake_observed_at']) or row['intake_observed_at'] > value['checked_at']
                or not valid_timestamp(row['source_checked_at']) or row['source_checked_at'] > value['checked_at']
                or row['source_status'] not in ('available', 'unavailable', 'invalid')
                or row['metadata_status'] not in ('current', 'retained', 'missing')):
            raise ValueError('Invalid terminal source record')
        seen.add(row['id'])
        if row['metadata_status'] == 'missing':
            if any(row[key] is not None for key in (*METADATA, 'source_fetched_at')):
                raise ValueError('Missing metadata cannot acquire a source timestamp')
        else:
            title, published, precision = (row[k] for k in METADATA[:3])
            if (not isinstance(title, str) or not 0 < len(title) <= 250
                    or any(watch.category(char) in ('Cc', 'Cf', 'Cs') for char in title)
                    or not isinstance(row['primary_sha256'], str) or not watch.SHA256.fullmatch(row['primary_sha256'])):
                raise ValueError('Invalid retained primary metadata')
            if precision == 'day':
                if date.fromisoformat(published).isoformat() != published or published > row['source_checked_at'][:10]:
                    raise ValueError('Invalid source publication day')
            elif precision != 'second' or not valid_timestamp(published) or published > row['source_checked_at']:
                raise ValueError('Invalid source publication timestamp')
            fetched = row['source_fetched_at']
            if fetched is not None and (not valid_timestamp(fetched) or fetched > row['source_checked_at']):
                raise ValueError('Invalid primary retrieval timestamp')
        if row['source_status'] == 'available':
            if row['metadata_status'] != 'current' or row['source_fetched_at'] != row['source_checked_at'] or row['error'] is not None:
                raise ValueError('Successful source check lacks a fresh retrieval')
        elif (row['metadata_status'] == 'current' or not isinstance(row['error'], dict)
              or set(row['error']) != {'kind', 'http_status'}
              or row['error']['kind'] != ('upstream-unavailable' if row['source_status'] == 'unavailable' else 'invalid-primary-metadata')
              or row['error']['http_status'] is not None and
              (type(row['error']['http_status']) is not int or not 100 <= row['error']['http_status'] <= 599)):
            raise ValueError('Failed source check cannot be current metadata')
    counts = value.get('counts', {})
    expected = {key: sum(row['source_status'] == key for row in value['records'])
                for key in ('available', 'unavailable', 'invalid')}
    if (not isinstance(counts, dict) or any(type(counts.get(key)) is not int for key in (*expected, 'selected', 'held'))
            or counts['held'] < 0
            or counts != {**expected, 'selected': len(seen), 'held': counts['held']}):
        raise ValueError('Terminal source counts disagree')
    expected_status = ('empty' if not seen else 'complete') if intake['status'] == 'current' else 'unavailable'
    if seen and expected['available'] != len(seen):
        expected_status = 'partial' if expected['available'] else 'unavailable'
    elif seen and intake['status'] != 'current':
        expected_status = 'partial'
    if value.get('status') != expected_status:
        raise ValueError('Terminal source health disagrees')
    return value


def read_bound(raw, release):
    if not 0 < len(raw) <= MAX_BYTES or sha256(raw).hexdigest() != release.get('terminal_feed_sha256'):
        raise ValueError('Terminal source bytes do not match the release')
    value = validate(json.loads(raw, object_pairs_hook=watch.unique_object))
    if (value['source_commit'], value['workflow_run']) != (release['source_commit'], release['workflow_run']):
        raise ValueError('Terminal source snapshot belongs to another release')
    return value


def checkpoint(release, request):
    if 'terminal_feed_sha256' not in release:
        return None
    try:
        return read_bound(request(watch.SITE + ASSET, MAX_BYTES), release)
    except (OSError, ValueError, KeyError, TypeError, AttributeError, RecursionError):
        return None


def asset_hashes(directory):
    return {name: sha256((directory / name).read_bytes()).hexdigest() for name in ASSETS}


def verify_release(release, request):
    assets = release.get('terminal_asset_sha256', {})
    if set(assets) != set(ASSETS):
        raise ValueError('Unexpected terminal asset set')
    value = read_bound(request(watch.SITE + ASSET, MAX_BYTES), release)
    for name, fingerprint in assets.items():
        if sha256(request(watch.SITE + name, 2_000_000 if name.endswith('.webp') else 500_000)).hexdigest() != fingerprint:
            raise ValueError('Live terminal asset bytes do not match')
    return value
