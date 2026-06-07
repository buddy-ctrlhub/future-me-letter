# Testing And Verification

## Local URLs

- Home: `http://127.0.0.1:8080/`
- Auth: `http://127.0.0.1:8080/auth`
- Dashboard demo: `http://127.0.0.1:8080/dashboard?test=1`
- Editor demo: `http://127.0.0.1:8080/capsule/new?test=1`
- Delivered capsule demo: `http://127.0.0.1:8080/capsule/demo-delivered-01?test=1`
- FAQ: `http://127.0.0.1:8080/faq`
- Privacy: `http://127.0.0.1:8080/privacy`

## Commands

Static checks:

```bash
npm run test:static
```

Production build:

```bash
npm run build
```

Start a clean local preview:

```bash
npm run dev:clean
```

E2E checks against the running preview:

```bash
npm run test:e2e
```

Visual smoke checks against the running preview:

```bash
npm run test:visual
```

This saves screenshots to `test-results/visual-smoke` and fails on browser errors or mobile horizontal overflow.

## Important Trap

Do not run a production build while the dev server is serving the same `.next` folder and then continue browser testing without restarting the dev server. That can create missing vendor chunk errors. After every build, restart the local preview with `npm run dev:clean`.

## Required Human-Like Checks

- Change language on home and dashboard.
- Create/write a demo time capsule.
- Upload at least one image.
- Record or simulate a voice memo path.
- Seal the capsule.
- Open a delivered demo capsule.
- Confirm no major page shows raw plugin/roadmap placeholder copy.
