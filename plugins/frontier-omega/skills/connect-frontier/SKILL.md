---
name: connect-frontier
description: Explain how to connect the FRONTIER Ω independent repository plugin to its explicitly started local MCP gateway. Use when setting up FRONTIER Ω.
---

# Connect FRONTIER Ω

This independent repository plugin points only to the public-data gateway at http://127.0.0.1:38501/mcp on the same machine. No connection to the member's private HARNESS or wallet is configured.

Check whether the FRONTIER Ω tools are available. If available, call find_opportunities with limit 2 and show the returned evidence status. If unavailable, explain that the owner needs a reviewed checkout of the repository and Node.js 22+.

Show the setup commands for that checkout:

    cd products/frontier-mcp
    npm install --ignore-scripts --no-audit --no-fund
    npm test
    npm run start:http

Explain that the process must remain running during use. The source checkout is separate from the installed plugin cache. Do not install software, launch a service, or modify files without permission. Do not expose the local port to the internet.

For a standalone desktop package, use the separately built marketplace artifact with bundled runtime files. For ChatGPT web, a qualified HTTPS endpoint and account eligibility are required; a localhost URL does not connect to ChatGPT web. Never invent an endpoint, promise access to private assets, or claim unattended ChatGPT subscription inference.

Answer in English or French according to the user's language.
