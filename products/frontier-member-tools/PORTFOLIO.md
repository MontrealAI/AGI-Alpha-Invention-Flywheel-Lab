# Productive Opportunity Portfolio Ω

The member workflow now retains the means of investigating and capturing future
possibilities, alongside today's opportunity hypotheses. It is an interactive
research portfolio connected to My Frontier, not an autonomous investment engine.

## Member journey

Open **Portfolio Ω** in either member language. The initial three records are
editable, authored research examples: CAPACITY RIGHTS, regenerating engineering,
and regenerating software. Their source labels do not claim economic success.

1. Record an important outcome, its constraint, reusable productive means, a
   plausible capture path, the strongest alternative and a decisive experiment.
2. Investigate through a reviewable My Frontier brief. The brief includes the
   selected record, linked means, reuse limits, prior judgments and comparisons.
   Staging does not call a model or change an active mission. Explicit activation
   uses the existing provider and mission authorization workflow.
3. Retain returned research explicitly. The editor starts it as a hypothesis.
4. Link software, methods, data, processes or recorded access to opportunities;
   retain source and reuse limits. Access descriptions do not grant permissions.
5. Add a frontier signal from the released public Atlas or another reviewed source.
   Exact selected capability tags suggest records to revisit. Signals may enable,
   challenge or contradict a premise. They do not certify transfer or value.
6. Record which signals a judgment considered. A changed record or a fresh signal
   reopens review. Compare a challenger; preserve the compared versions and reason.
7. Construct a successor with explicit parent and asset links. Lineage records
   intended reuse, not a measured causal advantage.

Recognizing an exceptional economic opportunity does not require actual sales,
payment, production or full-cost accounting. Qualitative taste and strong
alternatives guide investigation. Reported evidence, judgments and realized
commercial results remain different claims. There are no automatic ROI scores,
portfolio valuations or preselected proven flagships.

## Implementation and persistence

- `opportunity-portfolio-core.mjs`: immutable validated records, bidirectional
  asset relationships, acyclic successor lineage, reconsideration queue, retained
  comparisons and bounded bilingual investigation/challenge briefs.
- `opportunity-portfolio-seed.mjs`: scoped public research examples and references.
- `opportunity-portfolio.mjs`: accessible member UI and local persistence.
- `economic-workspace.mjs`: returned-research retention and existing instruments.
- `frontier-mission-ui.mjs`: explicit draft handoff to the existing mission entry.

Data stays in the open tab by default. Export/import uses a versioned JSON format
with a 1 MiB portable-file bound. Imports are validated, previewed and explicitly
accepted before replacing the open portfolio. Save-on-device is explicit and not
automatic; localStorage is unencrypted. Restore is explicit. Member lock clears
the open records, drafts and pending asynchronous imports. An explicitly saved
copy remains until the member forgets it. Public GitHub Pages code and example
data are not confidential server resources.

No crawler, scheduled research, portfolio-wide model submission or paid model
connection is added. Existing Atlas publication supplies public references;
members choose what to link. OMNI informs contextual judgment and preserved
exploration, but its training algorithm is not implemented here.

## Qualification

The normal `research-pages.yml` candidate and production gates include:

- Pure-core transition tests in `tests/test_opportunity_portfolio.mjs`.
- Existing member, mission, research-site and Atlas tests.
- Isolated-wallet browser journeys in English/French at desktop/mobile sizes:
  signal → review → retained means → successor → investigation → comparison →
  export/import and explicit device persistence; untrusted text and lock races.
- Explicit publication allowlisting and release SHA-256 bindings for all three
  portfolio modules, followed by live byte and browser verification.

The browser fixtures exercise membership navigation without real transactions.
They do not bypass membership for actual visitors. Passing software checks proves
the described workflow, not economic discovery quality or commercial returns.
