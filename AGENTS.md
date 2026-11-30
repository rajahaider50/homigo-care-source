# Homigo Care project rules

This repository is maintained under the Haider-Ai brand. Keep the source, app metadata, documentation, and release artifacts consistent with Homigo Care and Haider-Ai.

- Prototype state lives on the device: `src/lib/pro/store.ts` (localStorage key `homigo-care-v3`); files (documents, photos, videos) in IndexedDB via `src/lib/pro/blobs.ts`. Why: pitch demo runs on one device and real people's data must never reach the repo or the public build.
- All business rules are pure functions in `src/lib/pro/{rules,platform,medication}.ts` with tests in `src/test/`. Why: rules can move to a server later unchanged.
- Never write real names, CNICs, registration numbers or document scans into source or `seed.ts`; seed data is fictional (Islamabad/Rawalpindi). Why: the deployed site is public.
- Admin approval must go through `approvalBlockers` (every document verified individually, register check, 3 test phases, interview for nurse roles). Why: credibility is the core pitch claim.
- Patient-facing strings go through `useLang().t()` (`src/lib/i18n.ts`); use logical spacing (`ms-`, `me-`, `start-`, `end-`) and `rtl:rotate-180` on direction icons. Why: Urdu switches the page to RTL.
- UI icons are lucide-react only, never emojis. Why: founder requirement.
- Layout: phone shell up to 440px, wider on md, and a left sidebar nav on lg (`TabBar`, `Screen` in `components/app/shell.tsx`). Why: must work on phones and desktops.
- Android: `capacitor.config.json` bundles `build/android-web` (built with `CAPACITOR_BUILD=1`, SPA mode) instead of loading a URL. Why: APK must contain the current app and work offline.
