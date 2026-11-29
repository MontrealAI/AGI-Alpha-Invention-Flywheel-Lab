"""Qualify truthful feed freshness, failed-source retention and exact release binding."""
from copy import deepcopy
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import sys
from unittest import TestCase
from unittest.mock import Mock
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import frontier_terminal_feed as feed
import frontier_public_watch as watch
from test_frontier_public_watch import PAPER, TAG, inbox, item, paper_page, release_record

A, B, C = ('a' * 40, 'b' * 40, 'c' * 40)
INTAKE = '2026-11-23T16:00:00Z'
NOW = datetime(2026, 11, 29, 17, 21, 0, tzinfo=timezone.utc)
NEXT = datetime(2026, 11, 29, 18, 21, 0, tzinfo=timezone.utc)
ID = 'arxiv:' + PAPER
LEDGER = {'records': [{'id': 'watch-arxiv-' + PAPER, 'sources': {ID: []}}]}


def build(raw=None, *, request=None, references=None, previous=None, revisions=None, holds=(), now=NOW):
    raw = inbox([item(PAPER + 'v1')]) if raw is None else raw
    return feed.prepare(revisions or [(A, INTAKE, raw)], references or {}, LEDGER, set(holds),
                        revision=C, run='1234567', head=B, previous=previous,
                        request=request or Mock(return_value=paper_page(PAPER + 'v1')),
                        clock=lambda: now)


class TerminalFeedTests(TestCase):
    def test_exact_source_version_day_precision_and_real_check_time(self):
        result = build()
        row, = result['records']
        self.assertEqual((result['status'], row['source_status'], row['metadata_status']),
                         ('complete', 'available', 'current'))
        self.assertEqual(row['id'], 'arxiv:' + PAPER + 'v1')
        self.assertEqual(row['source_published_at'], '2026-01-10')
        self.assertEqual(row['source_published_precision'], 'day')
        self.assertEqual(row['primary_sha256'], sha256(paper_page(PAPER + 'v1')).hexdigest())
        self.assertEqual(row['intake_observed_at'], INTAKE)
        self.assertEqual(row['source_fetched_at'], '2026-11-29T17:21:00Z')
        self.assertEqual(row['source_checked_at'], result['checked_at'])
        self.assertEqual(row['atlas_record_id'], 'watch-arxiv-' + PAPER)
        self.assertNotIn('published_at', result)  # Staging is not actual publication.
        self.assertFalse(result['refresh']['continuous'])

    def test_github_release_keeps_observed_second_precision_and_timezone(self):
        raw = json.dumps({'tag_name': TAG, 'draft': False,
                          'published_at': '2026-11-16T23:45:00-05:00'}).encode()
        result = build(inbox(possible=[item(TAG, 'lean4')]), request=Mock(return_value=raw))
        row, = result['records']
        self.assertEqual(row['source_published_at'], '2026-11-17T04:45:00Z')
        self.assertEqual(row['source_published_precision'], 'second')
        self.assertEqual(row['url'], 'https://github.com/leanprover/lean4/releases/tag/' + TAG)
        self.assertEqual(watch.evidence(item(TAG, 'lean4'), Mock(return_value=raw))[2], '2026-11-17')

    def test_partial_outage_retains_successful_metadata_without_refreshing_its_fetch_time(self):
        raw = inbox([item(PAPER + 'v1')], [item(TAG, 'lean4')])
        def available(url, limit):
            return paper_page(PAPER + 'v1') if 'arxiv' in url else release_record()
        previous = build(raw, request=available)
        def partial(url, limit):
            if 'arxiv' in url:
                raise HTTPError(url, 503, 'unavailable', {}, None)
            return release_record()
        result = build(raw, request=partial, previous=previous, now=NEXT)
        row = next(r for r in result['records'] if r['source'] == 'arxiv')
        self.assertEqual(result['status'], 'partial')
        self.assertEqual(result['counts'], {'selected': 2, 'available': 1, 'unavailable': 1, 'invalid': 0, 'held': 0})
        self.assertEqual((row['source_status'], row['metadata_status']), ('unavailable', 'retained'))
        self.assertEqual(row['source_fetched_at'], '2026-11-29T17:21:00Z')
        self.assertEqual(row['source_checked_at'], '2026-11-29T18:21:00Z')
        self.assertEqual(row['error'], {'kind': 'upstream-unavailable', 'http_status': 503})
        recovered = build(raw, request=available, previous=result, now=NEXT)
        self.assertEqual(recovered['status'], 'complete')
        self.assertTrue(all(r['metadata_status'] == 'current' and r['error'] is None for r in recovered['records']))

    def test_historical_metadata_does_not_gain_an_unobserved_fetch_time(self):
        historical = {ID: [{'source_version': PAPER + 'v1', 'title': 'Historical verified metadata',
                           'source_date': '2026-01-10', 'primary_sha256': 'a' * 64}]}
        result = build(references=historical, request=Mock(side_effect=TimeoutError('private detail')))
        row, = result['records']
        self.assertEqual(result['status'], 'unavailable')
        self.assertEqual(row['metadata_status'], 'retained')
        self.assertIsNone(row['source_fetched_at'])
        self.assertEqual(row['title'], 'Historical verified metadata')
        self.assertNotIn('private detail', json.dumps(result))

    def test_failed_new_version_cannot_inherit_previous_version_metadata(self):
        old = build()
        result = build(inbox([item(PAPER + 'v2')]), previous=old,
                       request=Mock(side_effect=TimeoutError()), now=NEXT)
        row, = result['records']
        self.assertEqual(row['source_version'], PAPER + 'v2')
        self.assertEqual(row['metadata_status'], 'missing')
        self.assertIsNone(row['title'])
        self.assertIsNone(row['primary_sha256'])
        self.assertIsNone(row['source_fetched_at'])

    def test_invalid_latest_inbox_preserves_records_but_marks_partial_intake(self):
        revisions = [(A, INTAKE, inbox([item(PAPER + 'v1')])),
                     (B, '2026-11-24T16:00:00Z', b'{"unknown": true}')]
        result = build(revisions=revisions)
        self.assertEqual(result['status'], 'partial')
        self.assertEqual(result['inbox']['status'], 'retained')
        self.assertEqual(result['inbox']['selected_commit'], A)
        self.assertEqual(result['inbox']['rejected_revisions'], 1)
        self.assertEqual(result['records'][0]['source_status'], 'available')

    def test_invalid_or_future_primary_metadata_never_becomes_available(self):
        for raw in (paper_page(PAPER + 'v2'),
                    paper_page(PAPER + 'v1').replace(b'2026/01/10', b'2026/11/30')):
            with self.subTest(raw=raw):
                result = build(request=Mock(return_value=raw))
                row, = result['records']
                self.assertEqual((result['status'], row['source_status'], row['metadata_status']),
                                 ('unavailable', 'invalid', 'missing'))
                self.assertIsNone(row['source_fetched_at'])

    def test_held_and_duplicate_sources_do_not_make_extra_requests(self):
        request = Mock()
        held = sha256(ID.encode()).hexdigest()
        raw = inbox([item(PAPER + 'v1')], [item(PAPER + 'v2')])
        result = build(raw, request=request, holds=[held])
        self.assertEqual(result['status'], 'empty')
        self.assertEqual(result['counts']['held'], 1)
        request.assert_not_called()
        request = Mock(return_value=paper_page(PAPER + 'v1'))
        result = build(raw, request=request)
        self.assertEqual(result['counts']['selected'], 1)
        request.assert_called_once()

    def test_status_counts_urls_and_timestamps_cannot_disagree(self):
        value = build()
        mutations = [
            lambda v: v.update(status='partial'),
            lambda v: v['counts'].update(available=True),
            lambda v: v['records'][0].update(url='https://example.invalid/source'),
            lambda v: v['records'][0].update(source_fetched_at=None),
            lambda v: v['records'][0].update(source_checked_at='2026-11-30T00:00:00Z'),
            lambda v: v['records'][0].update(metadata_status='retained'),
        ]
        for mutation in mutations:
            copy = deepcopy(value); mutation(copy)
            with self.subTest(copy=copy), self.assertRaises(ValueError):
                feed.validate(copy)

    def test_release_binds_feed_source_run_and_every_terminal_asset(self):
        value = build(); raw = feed.canonical_json(value)
        payloads = {name: name.encode() for name in feed.ASSETS}
        release = {'source_commit': C, 'workflow_run': '1234567',
                   'terminal_feed_sha256': sha256(raw).hexdigest(),
                   'terminal_asset_sha256': {name: sha256(data).hexdigest() for name, data in payloads.items()}}
        def request(url, limit):
            name = url.removeprefix(watch.SITE)
            return raw if name == feed.ASSET else payloads[name]
        self.assertEqual(feed.verify_release(release, request), value)
        with self.assertRaisesRegex(ValueError, 'bytes'):
            feed.read_bound(raw + b' ', release)
        with self.assertRaisesRegex(ValueError, 'another release'):
            feed.read_bound(raw, {**release, 'workflow_run': '7654321'})
        with self.assertRaisesRegex(ValueError, 'another release'):
            feed.read_bound(raw, {**release, 'source_commit': A})
        with self.assertRaisesRegex(ValueError, 'asset set'):
            feed.verify_release({**release, 'terminal_asset_sha256': {}}, request)
        payloads[feed.ASSETS[0]] += b'changed'
        with self.assertRaisesRegex(ValueError, 'asset bytes'):
            feed.verify_release(release, request)
        self.assertIsNone(feed.checkpoint(release, Mock(return_value=b'{}')))
        self.assertIsNone(feed.checkpoint(release, Mock(side_effect=TimeoutError())))

    def test_duplicate_json_keys_and_missing_byte_pin_are_rejected(self):
        value = build(); raw = feed.canonical_json(value)
        with self.assertRaisesRegex(ValueError, 'bytes'):
            feed.read_bound(raw, {'source_commit': C, 'workflow_run': '1234567'})
        raw = raw.rstrip()[:-1] + b',"status":"complete"}\n'
        release = {'source_commit': C, 'workflow_run': '1234567',
                   'terminal_feed_sha256': sha256(raw).hexdigest()}
        with self.assertRaisesRegex(ValueError, 'Ambiguous'):
            feed.read_bound(raw, release)
