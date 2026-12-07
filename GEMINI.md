# Modelapse

Bilingual (`zh`/`en`) zero-database edge digital museum of AI models and signature tests (Cloudflare Workers Static Assets + offline `@modelapse/cli` compiler).

## Irreducible Editorial & Operational Guardrails

- **Product priority**: `Artifact > Time > Evidence > Score`. This is a longitudinal museum, never a leaderboard; never frame a single weak output as model "degradation / 降智".
- **Preserve imperfections & immutable prompts**: Never hand-fix archived model SVG/HTML/text glitches—flaws are valid historical specimens. Published template prompts are immutable; behavioral changes require a new version, and external template authorship stays attributed.
- **Provenance epistemology**: Never infer `first_party_direct` / `E4` from outputs, screenshots, or request IDs alone. Third-party gateways remain `routed_provider`; cloud backdoors (Azure/Bedrock/Foundry with `NoAutoUpgrade`) must be tagged `cloud_hosted`. Pin dated checkpoint IDs instead of floating `-latest` aliases.
- **Active vs retired boundaries**: Active web routes live in `apps/web/src/pages/`. `apps/web/src/routes/`, `apps/web/src/modelapse.ts`, `apps/api/`, `apps/runner/`, and `packages/{database,persistence,control-plane,catalog-admin}` are retired v0.28 legacy code.
- **Cloudflare Dashboard note**: Keep Scrape Shield Email Address Obfuscation disabled on `modelapse.com` and avoid `@` in visible version badges.
- **Documentation discipline**: This repo intentionally has no nested `GEMINI.md`/`AGENTS.md`/`CLAUDE.md` files and no `docs/` specs (overrides global L2 doc sowing); do not look for or recreate them. Encode new invariants in `scripts/lint-architecture.mjs`, Zod schemas, or tests, and keep root `GEMINI.md` <= 2,500 bytes.
- **Verification gate**: Run `npm run lint && npm run content:validate && npm run typecheck && npm test` (and `npm run content:compile` after editing `content/`).
