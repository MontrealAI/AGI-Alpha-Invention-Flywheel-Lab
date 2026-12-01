# FRONTIER Ω — Integrated product acceptance

**Discover the economy that could exist — and invent the means to participate in its creation.**

This candidate integrates three disjoint implementation tracks into the current main tree. It is not a completed autonomous enterprise, a public-directory listing, or a production deployment.

## Exact lineage

- Main base: `edbbbbe5c20e1bc8a61b599c6419c3727ba2f368`.
- Economic Capture / Asset Factory (PR #630): `e70baec0e552429b44fa869e5993bdf1c41033e8`. Retains source-led discovery, bounded construction, strong complete comparisons, meaningful successor work and commercial-closeout semantics. Release staging now packages the operated Asset Factory as a single regular ZIP, preserving the existing fail-closed inventory.
- Independent marketplace and MCP (PR #644): `aed3e2d5f1155ad6a6e834858814cc15af9f51d1`. Public research only, seven scoped tools, local transport and bundled desktop package.
- Member wire and direct local discovery (PRs #643 and #645): `45c494faf1716d52ced56ca03c778ca14a7196fc`. Concise bilingual workflow, strict structured delivery, local companion dispatch and artifact identity checks.
- This integration also connects the independent plugin documentation to the existing bilingual My Intelligence surface.

## The intended experience

1. Open FRONTIER Ω and inspect what changed, why it matters and which reviewed or unreviewed possibilities deserve investigation.
2. Choose a scope and run discovery locally using the existing paired, authorized HARNESS companion; the returned opportunity artifact is rendered as hypotheses in the member experience. No copy-and-paste is required on that path.
3. Choose a compelling candidate. Preserve its strongest complete alternative, provenance, proposed productive means, acceptance and falsification before running experiments.
4. Execute, retain verified-in-scope artifacts and test distinct successors against fresh and ordinary reuse. Preserve rejected candidates and unknown complete costs.
5. Access public research from a compatible desktop AI through the independent marketplace. ChatGPT web custom MCP requires a separately qualified HTTPS endpoint.

## Release gates (do not infer a later gate from an earlier one)

| Gate | Required observation |
| --- | --- |
| Integration | Exact merged source, all relevant CI, existing security and release gates, English/French desktop/mobile replay. |
| Native discovery | Real authorized local companion and model generate a valid artifact, exact bytes are bound to the run, and the member can retain a candidate. Failed/incomplete returns remain visible and unpromoted. |
| MCP / desktop | Both protocol transports and the actual bundled package pass; install and operate in a compatible authenticated member environment. Public tools never cross the private boundary. |
| Productive cycle | A consequential opportunity, actual construction, independent-in-scope acceptance and capable alternative, retained working asset, and distinct successor consuming that asset. |
| Autonomous recurrence | A newly observed change drives a bounded new discovery and useful construction without the member transporting model output. Demonstrate interruption recovery and no unauthorized calls. |
| Economic realization | Separate evidence of voluntary beneficiary acceptance and actual returns after complete costs; no sale is required merely to recognize a promising invention. |

The currently available local discovery operation is member-initiated, not an unattended watch-to-invention loop. A public metadata observation is not a verified capability advance. A released local tool is not an accepted beneficiary outcome. Model hypotheses and authored fixtures do not prove new economic power.

The [buffered discovery replay](evidence/native-discovery-20261130/README.md) captures actual browser pairing, local model readiness, discovery dispatch and the exported pause. The [streamed checkpoint replay](evidence/native-discovery-checkpoints/README.md) records actual local model output and the remaining quality gap. A complete shortlist marks structural delivery, so verification and capability inheritance stay gated. The [deadline-backed offer experiment](../../campaign/frontier-economic-capture-20261129/promise-capacity/README.md) exercises a retained Asset Factory calendar and a fresh successor under modeled shop conditions.

## Protected member connection

The independent marketplace offers seven public research tools. The member page's wallet check controls browser access. The local companion authorizes access to its private workspace through owner-controlled pairing, scoped sessions and model permission. A paired local workspace does not supply a verified wallet identity to MCP.

The repository includes a [separate HTTPS MCP resource](member-server.mjs) with the gated `get_member_brief` operation. The resource checks the issuer signature, exact audience, delegated read scope, token lifetime and current Ethereum eligibility before each MCP request. The read-only brief combines dated observations, reviewed possibilities and the published instrument index. Local work requires separate companion authorization.

To operate it, configure an approved OAuth authorization server, TLS certificate and independently controlled Ethereum mainnet RPC. The authorization server must authenticate the wallet using [Sign-In with Ethereum](https://eips.ethereum.org/EIPS/eip-4361) as part of its authorization-code flow with PKCE. It must bind authentication to the verified origin, chain, wallet and signed membership route, atomically consume a one-time nonce, and issue an RFC 9068 access token. The resource expects a sole audience equal to the exact `https://<host>/mcp` URL, `typ` of `at+jwt`, an `ES256` or `RS256` key from the configured issuer, an Ethereum mainnet CAIP-10 `sub`, and `frontier:member:read` in `scope`. Set `frontier_eligibility` to `token` or `club`, and supply `frontier_ens_label` for the latter. Maximum token validity is 15 minutes.

The listener is opt-in via `npm run start:member`. Its required settings are `FRONTIER_MEMBER_RESOURCE`, `FRONTIER_MEMBER_ISSUER`, `FRONTIER_MEMBER_JWKS`, `FRONTIER_MEMBER_ETHEREUM_RPC`, `FRONTIER_MEMBER_TLS_CERT` and `FRONTIER_MEMBER_TLS_KEY`. It binds TLS on loopback, port 38502 by default. Use the approved ingress with the resource hostname and preserve the request path and Host header. The OAuth Protected Resource Metadata is advertised on the authorization challenge. Keep TLS keys and RPC credentials in the host's approved secret store. Provision the authorization server, certificate and ingress through their normal operating procedures.

Qualify that path with an eligible and an ineligible wallet, concurrent nonce redemption, expiry, a changed chain record, wrong audience or workspace, and unavailable eligibility data. Test ChatGPT and Codex on their supported transports separately. [ChatGPT's documented plan permissions](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) give Pro users read/fetch access to custom servers and reserve full web MCP support for eligible Business and Enterprise/Edu workspaces.

No new inference API, spend, credentials, hosting, wallet scope or private portfolio synchronization is authorized by this integration. Preserve original independent evidence and normal merge and publication safeguards. The member's ChatGPT Pro subscription remains optional for interactive judgment; do not automate its consumer interface as an inference API.

## Français

La destination est une machine qui découvre les possibilités productives de demain et invente les moyens de les saisir. Cette intégration réunit l’expérience membre bilingue, la découverte locale autorisée, les instruments du HARNESS et un marché indépendant de plugins. Les tests d’intégration, l’installation réelle et un cycle économique productif vérifié restent distincts. Aucune autonomie continue, rentabilité, permission nouvelle ni publication en production n’est déduite de la présence du code.

Le marché indépendant donne accès à sept outils de recherche publique. Le service MCP membre vérifie le jeton de l’émetteur OAuth et l’admissibilité sur Ethereum avant de donner accès à la synthèse en lecture seule. Son déploiement exige un émetteur autorisé qui vérifie la signature du portefeuille, un certificat TLS et un accès Ethereum indépendant. Le jumelage du compagnon demeure une autorisation distincte pour le travail local. La découverte locale conserve chaque piste admissible et permet de reprendre une exécution interrompue.

## SOVEREIGN Job handoff

A separately deployed member resource can provide `get_native_job_handoff` when an operator explicitly provisions `FRONTIER_NATIVE_WORKBENCH`. The existing protected-resource checks finish before the tool receives a subject. The approved configuration binds each exact member subject and Job to one native principal. Membership carries no native signing or spending authority.

The operator-owned configuration identifies absolute paths for `executable` (installed `sovereign-economy`), `store`, `genesis`, `seals` and `head`. Set `chain` to the independently approved dual commitment. Supply `bindings` with a `subject` in the existing `eip155:1:0x…` form, an exact `job`, a native `actor`, and an optional absolute `docket` directory previously verified for that commission. The publisher of the approved head file updates its `chain`, decimal-string `height` and `tip` after certified synchronization. Protect the configuration and mapping as private operator data.

The companion returns a versioned document as exact text. Preserve it as text through the MCP client to avoid rounding integer quantities. When a proposal is available, the paired client can pass its unsigned handoff to the sovereign wallet for review. The resource has no signature API. The wallet performs local authorization and verifies the resulting certificate. Keep authorization tokens and native keys in their respective boundaries.

### Transmission d’un mandat SOVEREIGN

La ressource membre vérifie d’abord l’admissibilité existante. Le lien est limité au membre, au mandat et au compte autorisés par l’opérateur. Le document demeure non signé et conserve les quantités exactes. Le compagnon transmet la proposition au portefeuille, où le titulaire vérifie les paramètres et autorise la signature. Le parcours réel exige une session membre autorisée et un compagnon jumelé.
