# Agent Handoff

## Current Technical State

The app is a Next.js 14 App Router project using TypeScript, Tailwind, Framer Motion, Supabase, Resend, and Playwright.

Key folders:

- `src/app` - pages and API routes.
- `src/components` - reusable UI and ritual components.
- `src/lib/i18n.tsx` - locale provider and translation dictionary.
- `src/components/ritual/TimeKeyRitual.tsx` - wax/key ritual component.
- `public/brand` - visual and motion assets.
- `tests` - static and E2E release checks.
- `.circleci/config.yml` - CI pipeline.

## Recently Fixed

- i18n hydration now starts from German on the server and reads localStorage after mount.
- E2E media preview waits for the preview to be visible.
- Visual smoke E2E captures desktop/mobile screenshots and fails on browser errors or mobile horizontal overflow.
- Supabase setup scripts no longer contain hardcoded secrets.
- CircleCI config runs static checks, build, clean preview, editor E2E, and visual smoke E2E.

## Known Risk

Next.js dev cache can break if a build and dev server share `.next` at the same time. Restart with `npm run dev:clean` before browser verification.

## Plugin/Asset Notes

Superpowers is used as the delivery workflow. CircleCI is used as the release pipeline. HeyGen and HyperFrames assets may live in `public/brand` or `output/hyperframes`, but product UI should not visibly say "HeyGen", "HyperFrames", or "Brand Film" unless Alaa explicitly asks for a behind-the-scenes page.

## Non-Negotiables

- Preserve Alaa's concept and wording.
- Keep code simple.
- Verify before claiming.
- Do not leak secrets.
