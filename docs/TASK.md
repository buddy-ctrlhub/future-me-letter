# Current Task

## Goal

Finish Message Future Me so it can be used and shipped without losing the original soul of the product.

The product is simple:

- A user writes a time capsule to their future self.
- They may attach images and voice memos.
- They choose a future date.
- They seal the capsule with a wax-first, key-second ritual.
- The capsule stays locked until time passes.
- When it arrives, opening it should feel like receiving a real letter from the past.

## Current Priority

1. Preserve the existing structure: landing, auth, dashboard, editor, capsule read/opening page, FAQ, privacy, error pages.
2. Fix and verify the real flows: auth screens, write capsule, media upload, voice memo, seal, dashboard, open delivered capsule.
3. Improve visual quality without replacing the original writing, time capsule, and time travel concept.
4. Make language switching work across German, Arabic, and English.
5. Keep the code as simple as possible.

## Do Not Do

- Do not add BTC, crypto, roadmap, vNext, brand film sections, or "phone app soon" to the product UI unless Alaa asks again.
- Do not delete pages or tabs.
- Do not overwrite Alaa's original texts with generic marketing.
- Do not claim something works until browser and test checks prove it.
- Do not expose Supabase service keys or other secrets.

## Definition Of Done

- `npm run test:static` passes.
- `npm run build` passes.
- The local app is running on `http://127.0.0.1:8080/`.
- `npm run test:e2e` passes against the running app.
- Browser screenshots exist for home, dashboard, editor, auth, FAQ, privacy, and delivered capsule.
- No obvious 404/500 errors in the browser run.
