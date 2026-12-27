# Launch UI adaptation

Upstream: https://github.com/launch-ui/launch-ui at 9387bec9436335ef9a109a2efe7fbe7631976158.
MIT notice: third_party/launch-ui/LICENSE.md.

Adapted free upstream files: components/sections/hero/default.tsx, components/ui/glow.tsx, components/ui/mockup.tsx, components/sections/cta/default.tsx. Their centered hero, two-layer radial glow, nested mockup frame, and bottom CTA composition are ported to semantic HTML/CSS for the existing Vite stack. No paid Launch UI Pro code or sample dashboard art copied. This is an adaptation, not a full Next.js template migration.

OwnEdge-specific work: canonical black/gold/white palette, Bebas Neue display typography (self-hosted via Fontsource), football-first copy and interactive deterministic match-week training preview, qualitative comparison, gated test-only account interface and free-personalised-programme offer in the hero and separate launch-updates section. The interactive preview is a sample, not real AI generation or a screenshot. The original public logo is included; genuine app media still needs approval. No billing logic or production flags changed.

Acceptance: npm test, npm run build, server smoke, visual browser checks at desktop/mobile sizes and keyboard interaction. Verify font asset loads with production CSP. Confirm account and checkout flows in staging. No claim of rendered quality or test billing success until validated.
