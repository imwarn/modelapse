# Modelapse

> *Watch AI evolve, one signature test at a time.*

Bilingual (`zh`/`en`) digital museum of AI models and signature tests, built with offline cryptographic capture (`@modelapse/cli`) and zero-database Cloudflare Workers Static Assets (`@modelapse/web`).

## Quick Start (Node.js 22+)

```bash
npm install
npm run lint
npm run content:compile
npm run typecheck
npm test
npm run dev -w @modelapse/web
```

- Live site: `https://modelapse.com`
- CLI reference: `npm run build:packages && node ./apps/cli/dist/src/bin.js --help`
- Contributing exhibits or archival relics: see [CONTRIBUTING.md](CONTRIBUTING.md)
