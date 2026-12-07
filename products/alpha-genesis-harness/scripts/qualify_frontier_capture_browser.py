#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Exercise the local English and French workbench in Chromium."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys
import threading

PRODUCT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(PRODUCT), str(PRODUCT / "tests")]
from bridge import frontier_capture, workshop
from test_workshop import authored_request
from test_frontier_capture import FrontierCaptureTests, agreement


def qualification(args):
    from playwright.sync_api import expect, sync_playwright

    args.output.mkdir(parents=True, exist_ok=False)
    fixture = FrontierCaptureTests()
    fixture.setUp()
    french = workshop.register(fixture.service, {
        **authored_request("4"), "objective": "Préparer un calculateur d’expédition",
    })
    fixture.service.step(french["id"])
    thread = threading.Thread(target=fixture.server.serve_forever, daemon=True)
    thread.start()
    evidence = []
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=str(args.browser.resolve()), headless=True,
                                                   args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"])
            for language, width, height, title, ready in (
                ("en", 1360, 840, "What frontier will you capture today?", "Private packet ready for review."),
                ("fr", 390, 844, "Quelle frontière franchirez-vous aujourd’hui?", "Dossier privé prêt à être examiné."),
            ):
                page = browser.new_page(viewport={"width": width, "height": height}, accept_downloads=True,
                                        locale="fr-CA" if language == "fr" else "en-CA")
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                run = french if language == "fr" else fixture.run
                page.goto(f"{fixture.server.origin}/frontier-capture.html?run={run['id']}&lang={language}")
                expect(page.get_by_role("heading", name=title)).to_be_visible(timeout=10000)
                expect(page.locator("#capture-result")).to_be_visible(timeout=10000)
                expect(page.locator("#capture-artifact")).to_have_value("instrument.json")
                terms = agreement()
                if language == "fr":
                    terms["route"] = frontier_capture.BOUND_ROUTE
                initial = {"name": "fixture-agreement.json", "mimeType": "application/json",
                           "buffer": json.dumps(terms).encode("ascii")}
                page.locator("#capture-agreement").set_input_files(initial)
                page.locator("#capture-prepare-button").click()
                expect(page.get_by_role("status")).to_have_text(ready, timeout=10000)
                expect(page.locator("#capture-packet")).to_be_visible()
                expected_scope = "Awaiting independent verification" if language == "en" else "En attente d’une vérification indépendante"
                expect(page.locator("#capture-packet-summary").get_by_text(expected_scope, exact=True)).to_have_count(2)
                assert page.evaluate("document.documentElement.scrollWidth === innerWidth"), language
                with page.expect_download() as download:
                    page.locator("#capture-download").click()
                packet = json.loads(Path(download.value.path()).read_bytes())
                assert packet["stage"] == "PRIVATE_DRAFT" and packet["sovereign_status"] == "UNVERIFIED"
                assert packet["agreement"] == terms and packet["flywheel"]["record"]["verification"]["status"] == "verified-in-scope"
                if args.sovereign_source:
                    sys.path.insert(0, str(args.sovereign_source.resolve()))
                    from sovereign_compute import frontier_capture as native
                    assert native.agreement_id(packet["agreement"]) == packet["agreement_id"]
                    assert native.entitlement_id(packet["agreement"]) == packet["entitlement_id"]
                    assert native.job_id(packet["agreement"]) == packet["native_job_id"]
                    assert native.evidence_id(packet["agreement"], packet["evidence"], packet["salt"]) == packet["evidence_commitment"]
                image = args.output / f"frontier-capture-{language}.png"
                page.screenshot(path=str(image), full_page=True)
                assert not errors, errors
                evidence.append({"language": language, "route": terms["route"], "viewport": [width, height], "screenshot": image.name,
                                 "screenshot_sha256": hashlib.sha256(image.read_bytes()).hexdigest(),
                                 "local_checks": packet["local"]["local_checks"], "browser": browser.version,
                                 "native_commitments_recomputed": bool(args.sovereign_source)})
                page.close()
            browser.close()
    finally:
        fixture.server.shutdown()
        thread.join()
        fixture.doCleanups()
    paths = ("app/frontier-capture.html", "app/frontier-capture.css", "app/frontier-capture.js",
             "bridge/frontier_capture.py", "bridge/server.py", "tests/test_frontier_capture.py")
    hashes = {name: hashlib.sha256((PRODUCT / name).read_bytes()).hexdigest() for name in paths}
    if args.source_revision:
        # The caller verifies the release archive before extraction. Confirm this
        # browser loaded exactly its listed files and expected source identity.
        manifest = json.loads((PRODUCT / "RELEASE-MANIFEST.json").read_bytes())
        archive_hashes = {item["path"]: item["sha256"] for item in manifest["files"]}
        assert re.fullmatch(r"[a-f0-9]{40}", args.source_revision)
        assert manifest["source_revision"] == args.source_revision and manifest["source_matches_commit"] is True
        assert all(archive_hashes.get(path) == sha for path, sha in hashes.items())
        revision = args.source_revision
        source_state = None
    else:
        root = PRODUCT.parents[1]
        revision = subprocess.check_output(["git", "-C", str(root), "rev-parse", "HEAD"], text=True).strip()
        source_state = subprocess.check_output(["git", "-C", str(root), "status", "--porcelain"], text=True)
    report = {"schema": "frontier.capture-browser-qualification.v1", "source_revision": revision,
              "working_tree_clean": source_state is not None and not source_state.strip(),
              "mode": "source-bound-extracted-archive" if args.source_revision else "checkout",
              "source_files_sha256": hashes,
              "scope": "Local UI with an authored workshop fixture. No member authentication, sovereign settlement or commerce.",
              "checks": evidence}
    (args.output / "browser-report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--sovereign-source", type=Path)
    parser.add_argument("--source-revision", help="Expected full source revision of an independently verified and extracted archive")
    qualification(parser.parse_args())


if __name__ == "__main__":
    main()
