# 🌌♾️ FRONTIER Ω — Bring Your Own Intelligence

**Independent distribution. Model-independent productive infrastructure.**

Version 0.1.0 release candidate: a public-data MCP gateway and portable desktop plugin source. This is not a published OpenAI directory listing, a running hosted service, or a qualified autonomous invention engine.

## What works in the candidate

The seven typed, read-only MCP tools project the existing reviewed terminal/economy catalogue and manifest-bound public source watch. The capacity scenario performs the existing bounded arithmetic. No wallet, private portfolio, local model inference, arbitrary code, payment, file retrieval, or write action is exposed. The catalogue is tied to the source edition in this checkout; the dated watch can retrieve fresh published metadata. Neither establishes novelty or profit.

## Local gateway / compatible clients

Requires Node.js 22+ and npm. From the repository checkout:

```sh
cd products/frontier-mcp
npm install --ignore-scripts
npm test
npm start
```

The last command is a stdio MCP server: configure a compatible client to launch `node` with the **absolute** path to this directory's `server.mjs`. Do not expect an interactive terminal UI. For local HTTP inspection run `npm run start:http`, then use `http://127.0.0.1:38501/mcp`. The HTTP server binds loopback, validates Host/Origin and exposes public data only.

## Independent GitHub marketplace

The repository catalogue is `.agents/plugins/marketplace.json`. Its first entry is FRONTIER Ω at `plugins/frontier-omega/`. The repository plugin requires local execution and uses the loopback HTTP gateway. Run `npm run start:http` from the same integration checkout before using it. Register the integration candidate in a compatible local Codex client:

```sh
codex plugin marketplace add MontrealAI/AGI-Alpha-Invention-Flywheel-Lab \
  --ref frontier/integrated-product-20261130 \
  --sparse .agents/plugins --sparse plugins/frontier-omega
```

Restart ChatGPT desktop, open the Plugins Directory in Work or Codex, choose **MONTREAL.AI — Independent Plugin Marketplace**, and install FRONTIER Ω. In Codex CLI, run `codex plugin add frontier-omega@montreal-ai-frontier`. Start a new session and ask FRONTIER Ω for a reviewed opportunity and its strongest alternative. Use `codex plugin marketplace add MontrealAI/AGI-Alpha-Invention-Flywheel-Lab` after the marketplace is qualified and merged. For a source-matched replay, substitute the exact tested commit SHA for the candidate branch in `--ref` and use the same SHA in the gateway checkout.

**FR.** Depuis une copie de la branche d’intégration, démarrez la passerelle avec `npm run start:http`, puis ajoutez le marché GitHub avec la commande ci-dessus. Redémarrez ChatGPT sur ordinateur et installez FRONTIER Ω depuis le marché MONTREAL.AI dans Work ou Codex. Dans Codex CLI, exécutez `codex plugin add frontier-omega@montreal-ai-frontier`. Ouvrez une nouvelle session et demandez une possibilité étudiée et sa meilleure solution de rechange. Après qualification et fusion, vous pourrez ajouter le marché depuis la branche principale. Pour reproduire un essai, utilisez le même identifiant de commit testé pour le marché et la passerelle.

## Independent desktop package

Run `npm run package:plugin` after installing dependencies in a Git checkout containing the canonical HARNESS commit pinned by `scripts/frontier_member_value.py`. The package build refuses to substitute another engine; shallow clones must fetch that pinned commit first. The build stages a self-contained plugin under `dist/marketplace/plugins/frontier-omega` with a bundled first-party server, runtime dependencies and skills. The surrounding marketplace includes `.agents/plugins/marketplace.json`. Use the extracted marketplace directory in compatible desktop local/repo marketplace settings, or distribute the qualified build through your own GitHub release. A source-only clone of the plugin template is not an installable package. Node.js 22+ must still be present. No lifecycle hook or automatic installation occurs.

## ChatGPT web custom integration

Once the owner deploys a qualified, rate-limited HTTPS MCP endpoint: Plugins → + → Add custom MCP server → enter the actual endpoint URL → review authentication and tools → Create as a plugin. Read/fetch on Pro and full MCP on eligible Business/Enterprise/Edu accounts remain subject to plan and account/workspace controls. No URL is invented or currently hosted by this PR. A loopback address is not reachable from ChatGPT web; do not expose the member companion directly. A separate public, public-data-only reverse proxy with TLS, request limits, correct Host handling, access policy and monitored availability is required. Private assets require user authentication, member isolation, scoped grants, and separate qualification.

No public directory submission or OpenAI API key is required for the local plugin or supported ChatGPT-initiated read-only interactions through an independently hosted endpoint. Hosting/network costs may apply. This does not confer an unattended inference API from a consumer subscription.

## Français

**FRONTIER Ω — Votre intelligence. Vos moyens productifs. Votre avantage.**

Installez Node.js 22+ et lancez les commandes ci-dessus depuis le dépôt. Le serveur stdio est destiné aux clients MCP compatibles. Le serveur HTTP local n'est pas un point de terminaison public. Les outils consultent des recherches publiques et exécutent un calcul borné; aucun portefeuille privé, droit acquis, revenu, paiement ou déploiement n'est présumé.

Pour installer le plugin de bureau indépendamment, construisez le paquet avec `npm run package:plugin`, puis utilisez le répertoire de marché local généré. Pour ChatGPT web, il faudra d'abord déployer un point de terminaison HTTPS approuvé; ajoutez ensuite un serveur MCP personnalisé dans Plugins. Vérifiez les permissions de votre compte. Aucune soumission au répertoire public n'est nécessaire pour ces voies de distribution.

## Evidence and boundaries

- [Current ChatGPT custom MCP permissions](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
- [OpenAI plugin packaging](https://developers.openai.com/plugins/build/plugins)
- [Portable Agent Plugins specification](https://agent-plugins.org/specification)
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)

Qualification is separate from live member installation. First verify both MCP protocol eras, the packaged stdio server, stale/tampered feed behavior and tool bounds. Next validate one actual Pro connection and a desktop install. Public directory publication remains optional. Persistent member execution, invention retention and successor discovery are later separately authorized integrations with HARNESS, not tools silently activated here.
