# One offline reader for multiple TEST histories

MONTREAL.AI asked whether a newcomer can verify a supported payment without
returning to the producer for a new executable. The original [terms](TERMS.md)
were [posted before construction](https://github.com/MontrealAI/CRYPTOGENESIS/issues/184#issuecomment-7739296022).
This is an engineering experiment for the beneficiary. The beneficiary has
not yet accepted delivery. No public pilot, signing, funds, revenue or live authority.

## Result

The same 94,295-byte HTML file verified a 7 TEST payment in the hybrid history
and a 3 TEST return transfer after a handover in a second history. The latter
receipt was assembled from previously certified public blocks. It is a fresh
input, not a newly submitted payment. A clean browser context on one Linux host
stood in for the second user. Human and physical-device trials remain open.

The original procedure [binds a reviewed template](https://github.com/MontrealAI/CRYPTOGENESIS/blob/f562789a59d904c13123ee75edcd62962f3de966/research/genesis_test/community/reproduce_payment.py)
to two pins. It does **not** need new cryptography or compilation at every receipt.
Keep the original reader when a verified matching copy exists. An expert can also
substitute two fields with the standard library. Requiring a producer or Python on
each new history is avoidable. We reused the exact Wallet worker and moved profile,
history and intended payment selection into a separately authenticated reference.
A hash utility alone cannot check quorum or inclusion. A new signature implementation
would repeat reviewed work. No-build remains preferable for a single known archive.

## Reproduce without a network connection

Obtain the following public inputs before disconnecting. Check them against
separately retained pins in [#188](https://github.com/MontrealAI/CRYPTOGENESIS/issues/188).
Preserve notices. Never accept sample pins as a decision about another payment.

- [A](https://github.com/MontrealAI/CRYPTOGENESIS/tree/999c29019c18e0ef55d9dc3741de697887bc4223/docs/continuity/source/hybrid-h7) — save verify-payment.html as hybrid.html and its ZIP as A.zip.
- [B](https://github.com/MontrealAI/CRYPTOGENESIS/tree/facc0a6b6d174248704d4ee1a24a241eb9ec668a/docs/continuity/source/host-loss) — save verify-payment.html as bound.html and its ZIP as B.zip.

Run in a fresh copy of this directory with Python 3.12. The optional browser tests
use Playwright with Chromium. Set CHROMIUM to the absolute path of that executable.
For the optional unsigned rules test, NODE is an installed, authenticated
[Linux NODE r6](https://github.com/MontrealAI/CRYPTOGENESIS/issues/188#issuecomment-7739000700).

```bash
python3 -B recover_template.py hybrid.html template.html
python3 -IB build.py template.html verify.html
python3 -IB examples.py A.zip B.zip cases > fixture-refs.txt
python3 -B test_reader.py verify.html cases fixture-refs.txt "$CHROMIUM"
python3 -B compare.py verify.html cases fixture-refs.txt template.html bound.html "$CHROMIUM" A.zip > local.json
"$NODE/env/bin/python" -IB escrow.py verify.html cases > model.json
cmp model.json reducer.json
```

Expected HTML SHA-256 is `4b93df1e85c43c026a086b71dc4419db33c37c5fca2bcd9a8664de3889a82bf2`.
The extractor reverses the original binding only for that exact upstream HTML.
It verifies the recovered template against the [upstream pin](https://github.com/MontrealAI/CRYPTOGENESIS/blob/f562789a59d904c13123ee75edcd62962f3de966/research/genesis_test/community/CHECKER.sha256).
The build transfers the worker and notices unchanged. No package code is loaded
from a receipt. Verify the resulting HTML before opening. Test-generated references
are for regression only. For a real check obtain this line independently.

```text
TEST1 <trust.json SHA-256> <wallet profile dual digest> <expected transaction ID> <minimum certified height>
```

Open verify.html offline. Paste the reference. Select trust.json and the latest
payment JSONL, then an optional earlier copy. Keep the saved JSONL, starting file
and an independently retained reference. Check the intended recipient and amount.
An authenticated but stale reference cannot establish current availability or
exclude every other history. The verifier checks historical membership and inclusion,
not private custody, current finality, fee economics or full state transitions.

En mode hors connexion, ouvrez verify.html. Collez la référence authentifiée
séparément. Choisissez trust.json puis le reçu JSONL le plus récent. Ajoutez une
copie antérieure pour comparer. Vérifiez le montant et le bénéficiaire. Conservez
le reçu, le fichier de départ et la référence indépendante. Ce contrôle historique
ne prouve ni la disponibilité actuelle ni les soldes.

## What the experiment measured

- Execution. [Two observations per route](observations.json), forward then reversed.
  The retained tool took 2.106 and 2.034 seconds. Rebinding the template took
  2.645 and 2.254 seconds including browser startup and checking. A ready-made
  matching reader took 2.886 and 2.826 seconds. Rebuilding the wrapper took 2.693
  and 2.767 seconds. These are noisy single-host observations. Total time includes
  startup, external expected-ID checks, comparable certificates and receipt checks.
  CPU covers the process and collected children. Peak RSS is cumulative across
  children. The rebuild starts at the verified worker template, with no upstream
  recompilation. Human review, upstream build, independent deployment, maintenance
  and incident costs are unknown. No complete-cost winner or incremental revenue.
- Scale. Two histories shared one executable. The retained HTML costs 1,864 more
  bytes than each bound reader. No capacity or population claim.
- Defense. Changed signed bytes with recomputed transport hashes, omitted and wrong
  pins, reversed checkpoints, wrong profile, cross-history inputs and substitution
  of a valid other transfer failed. Fresh input clears prior success. [Reducer
  checks](reducer.json) use native_jobs.apply from the installed wheel in memory.
  Distinct labels simulate roles. Settlement and refund were each applied once,
  with duplicate attempts refused. No certified Job, signature, fee or independent verdict.
- Operation. Chromium 158, EN/FR, 1280 and 360 pixel views. Recovered from bad
  inputs and compared the exact downloaded bytes. Earlier test failure after
  toggling French came from checking English wording after the switch. The first
  reducer attempt refused a long protocol string. It now commits the terms hash.
  These attempts incur unmeasured recovery work. They are excluded from route times.
- Evolution. The fresh D case used the hybrid return transfer. A header prefilter
  routed an unrelated payment to hold without a full check. On the matched input
  it still required the full check and was slower (1.534 vs 0.914 seconds).
  Neither a header nor the routing rule can confer acceptance. A saved verification
  on a misrouted request is distinct from improved overall selection or lower cost.

## Limits and continuing obligations

Only the reviewed four-seat TEST payment-v1 scope is supported. Limits are 2 MiB
for trust, 16 MiB per receipt, 16,384 blocks and 120 seconds per attempt.
The two archived profiles have no native Compute configuration. The Wallet
membership code recognizes transfers, sponsored accounts and governed replacement.
An approved pilot needs demonstrated Job execution and Wallet compatibility on
its chosen continuous history before funding. No fallback to a new chain or an
ignored transaction type. Requalify changed formats, workers, assets and rights.
Retain original copyrights, attribution, upstream notices and independent evidence.
No transfer of title or new licence is asserted. Commission each follow-on under
separate terms and authority. See the public [operating decision](https://github.com/MontrealAI/CRYPTOGENESIS/issues/184#issuecomment-7726779140).

## Ω Asset · payment-v1 · field use

The unchanged reader is the executable. Keep the exact HTML, original source,
worker notices, [terms and rights](TERMS.md), reproducible build above and
[separate public reader digest](https://github.com/MontrealAI/CRYPTOGENESIS/issues/188#issuecomment-7739645253).
Version 1 supports historical TEST transfers only. No proof supplies an
executable or establishes its own checkpoint. A new assignment requires fresh
evidence, authorization and review. No signing or settlement permission travels.

**Independent recipient** — obtain the transfer ID, trusted checkpoint digest,
profile pin and required minimum height from the accepted witness separately.
Use that single TEST1 line with the unchanged reader on a clean offline machine.
Compare the first and later copies, payment, fee, roster and heights. Reject a
substituted transfer. Preserve the original inputs and signed decision privately.
Return accept, reject or unable to check, the reason, elapsed effort and a
redacted evidence reference through the existing handoff. The automated check
cannot supply another person's verdict.

**Destinataire indépendant** — obtenir séparément la référence TEST1 auprès
du témoin accepté. Sur un ordinateur vierge hors ligne, utiliser le même
vérificateur pour comparer les deux reçus, le paiement, les frais, les
validateurs et les hauteurs. Refuser tout autre virement. Conserver les
originaux en privé. Indiquer le résultat, le motif, le temps et la référence
expurgée. Une nouvelle mission exige son propre accord.

### Matched measurement on new inputs

The optional field tool needs Python, Playwright and local Chromium on Linux.
An ordinary reader needs only the HTML and browser. Run in a disconnected
environment. Pass the independent reference as a separate single-line file.
Use an existing authenticated bound checker when available. Otherwise omit
--prebound to time ordinary template binding. Reverse order on the next task.

```sh
python3 -IB field.py verify.html template.html independent.txt trust.json \
  earlier.jsonl later.jsonl "$CHROMIUM" --prebound verify-payment.html
```

Both arms require the exact expected transfer, strict chronological advancement,
minimum terminal height, matching payment facts, fee, certificate and handover
checks by the reviewed worker. The tool pins the reader, template and terms.
Exit 0 means both routes returned matching facts. Keep every result including
nonzero exits. A mismatch requires investigation. Do not submit raw files or
digests of private inputs publicly.

For each assignment retain actual setup, operator time, CPU and elapsed time,
storage, review, support, failures, recovery, ongoing maintenance and displaced
work. Record already-bound reuse, binding where necessary, retained reuse and
declining the work. Only compare accepted outcomes with the same scope. Keep
unknowns explicit. The tool reports machine timings, with input checks outside
the timed region. It cannot measure full costs, confer rights or release escrow.

## Blind handoff · registered for preparation

[Operator instructions in English and French](OPERATOR.md) · [Job coordinator and independent review](HANDOFF.md)
· [Original terms and current status](https://github.com/MontrealAI/CRYPTOGENESIS/issues/184#issuecomment-7739296022)

The original HTML and terms remain frozen. After reproducing template.html and
verify.html as above, build separate archives. The operator receives a reader,
instructions, blank form and integrity manifest. Only the coordinator receives
the assembly tools. Neither archive includes a case, target, trusted reference
or decision. Obtain all pins independently. Run the following checks using only
the old public fixtures and, optionally, the prior privately retained 12-block
kit. Do not give practice answers or test scripts to the blind operators.

```sh
python3 -B pack_handoff.py new-output
python3 -B test_blind.py cases fixture-refs.txt "$CHROMIUM"
PYTHONPATH="$NODE" "$NODE/env/bin/python" -B test_readback.py "$OLD_KIT"
```

The test first caught a parsing error in the chain identifier. The ordinary
viewer displays a separator after TEST. The corrected comparison extracts the
complete dual commitment and rejects the known rehearsal histories. Automatic
comparisons of scripted reports, negative controls and existing settlement
proofs remain engineering checks. No independent delivery, full-cost win or
improved construction method is established.
