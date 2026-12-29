# Approved OwnEdge app screenshots

These are genuine captures from app develop commit `00be75e468ee49da8f67c39cb3a33673598a8d1c`, approved by Jamie on 28 December 2026. Screens were captured at 390 × 844 logical pixels, DPR 3 (1170 × 2532 pixels).

| Placement | Approved capture |
| --- | --- |
| Hero | Home during Alex Morgan’s match week |
| Planning | Weekly planner, Tuesday selected; full week strip and remaining agenda visible |
| Training | Guided Back Squat workout, set 1 logged and set 2 ready |
| EdgeWise | Match-week question and the app’s existing canned fixture-provider reply |
| Progress | Five fictional 10 m sprint test results |

All player data is fictional. The app ran only against isolated local Firebase emulators using `demo-ownedge-task3`. The capture browser blocked production Firebase requests. No app source changes, live accounts or production services were used.

The EdgeWise image shows the genuine interface and an existing pre-written local fixture reply; it is not evidence of a live AI response. The website discloses fictional player data and the pre-written example reply. The separate interactive sample week remains clearly labelled as an illustrative, pre-written demo.

Approved PNG originals and their SHA-256 provenance remain outside this public repository under `~/ownedge-website-work/screenshots-task-3/`. Published assets in `public/screenshots/` are lossless WebP derivatives at widths 390, 780 and 1170, plus 780-pixel PNG fallbacks. Images retain their full original aspect ratio and are not cropped, retouched or reconstructed. Smaller derivatives are resized only.

The hero loads eagerly with high priority; all feature screenshots load lazily. Every image has intrinsic dimensions and descriptive alt text.

## Local verification on a shared machine

Use Node 22. The default Playwright preview ports remain 8080 and 8081. Override `PLAYWRIGHT_PREVIEW_PORT` and `PLAYWRIGHT_MEMORY_PORT` when those ports belong to another run. The second server uses in-memory sign-ups for tests; no real sign-up service is contacted.

Keep the latest `website/task-4-early-access` corrected free programme offer and sign-up form. This change does not enable billing, production data collection, publication or deployment.

## Verification — 28 December 2026

- Node 22.24.0: 20 unit tests passed and production build passed.
- All 11 Playwright browser tests passed on isolated ports 18030/18031 using the installed Chromium override. The workspace engine permits `npx playwright test` as the equivalent of the package’s browser-test script.
- Checked both 1440 × 1000 and 390 × 844 layouts: all five app images decode at their full aspect ratio; no horizontal overflow or browser page errors. PNG fallbacks decode at 780 × 1688 pixels.
- Reviewed the hero, all four feature cards and the early-access form at both widths. Form checks use in-memory storage only.
- The sample-week demo, corrected free offer/FAQ and early-access section are unchanged from Task 4; server, shared policy, sign-up JavaScript, configuration and dependencies are unchanged.
- Review screenshots are included under `visual-checks/task-3-*.webp`; uncompressed captures remain outside this repository.
- Existing dependency baseline remains eight moderate advisories; no dependency upgrades are part of this change.
