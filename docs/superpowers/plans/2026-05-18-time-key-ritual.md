# Time Key Ritual Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make sealing and opening feel like a tactile wax-and-key ritual while removing product copy that distracts from the core flow.

**Architecture:** Add one focused client component for the ritual interaction, reuse it in the editor and capsule reader, and keep persistence logic in the existing pages. Sound stays in `src/lib/sounds.ts`; page copy stays product-first.

**Tech Stack:** Next.js App Router, React, Framer Motion, lucide-react, Web Audio API, Browser plugin validation.

---

### Task 1: RED Test

**Files:**
- Create: `tests/ritual-static.test.mjs`

- [x] **Step 1: Write a failing static product test**

The test checks for the new ritual component, the seal/open test IDs, and removal of disliked dashboard/landing copy.

- [x] **Step 2: Run the test to verify it fails**

Run: `node tests/ritual-static.test.mjs`
Expected: FAIL because `src/components/ritual/TimeKeyRitual.tsx` does not exist yet.

### Task 2: Ritual Component

**Files:**
- Create: `src/components/ritual/TimeKeyRitual.tsx`
- Modify: `src/lib/sounds.ts`

- [x] **Step 1: Add wax, lock, unlock, and paper sound helpers**
- [x] **Step 2: Build a pointer/touch-driven ritual with two stages**
- [x] **Step 3: Expose stable `data-testid` hooks for browser QA**

### Task 3: Product Integration

**Files:**
- Modify: `src/app/capsule/new/CapsuleEditorContent.tsx`
- Modify: `src/app/capsule/[id]/page.tsx`
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/app/page.tsx`

- [x] **Step 1: Run the ritual before final scheduling**
- [x] **Step 2: Replace click-to-break with unlock-then-unfold**
- [x] **Step 3: Remove Lab/Roadmap/Brand Film/21st labels from user-facing UI**

### Task 4: Verification

**Files:**
- No committed test artifacts.

- [x] **Step 1: Run `node tests/ritual-static.test.mjs`**
- [x] **Step 2: Run `npm run build`**
- [x] **Step 3: Use Browser to test app load, dashboard, editor media upload, ritual interaction, and open ritual**
