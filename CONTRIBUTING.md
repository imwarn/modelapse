# Contributing to Modelapse / 参与 Modelapse 馆藏共建

Modelapse preserves both cryptographically sealed live captures and verifiable historical relics of retired AI models.

## How to Contribute

1. **No-code relic donation (Tier 3 / Tier 4)**: Open an issue with [`.github/ISSUE_TEMPLATE/donate-relic.yml`](.github/ISSUE_TEMPLATE/donate-relic.yml) including the verbatim prompt, unmodified output, and primary-source timestamp link.
2. **CLI capture or relic import (PR)**:
   - Install and build: `npm install && npm run build:packages`
   - Inspect all subcommands, presets, and flags: `node ./apps/cli/dist/src/bin.js --help`
   - Never commit API keys or private signing keys; pass credentials via environment variables only.
   - Add exhibit JSON entries under `content/exhibits/` (and model/radar updates under `content/models/index.json` / `content/sunset-watch.json`).
   - Run the verification gate before opening a PR:

```bash
npm run lint && npm run content:validate && npm run content:compile && npm run typecheck && npm test
```

## Editorial Guardrails

- **Preserve imperfections / 忠实原件**: Never hand-fix archived SVG coordinates, HTML bugs, or flawed model outputs.
- **Provenance honesty**: Never label routed gateways, cloud backdoors, or community outputs as `first_party_direct` / `E4`.
- **Bilingual parity**: Provide accurate, restrained `zh` and `en` text for all curatorial metadata.
