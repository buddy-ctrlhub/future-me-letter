# Trilingual I18n Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add German, Arabic, and English to the existing app without changing the product concept or rebuilding the UI.

**Architecture:** Use a lightweight client-side i18n provider with localStorage persistence, a global language switcher, and RTL document direction for Arabic. Translate the main product surfaces first: home, auth, dashboard, editor, ritual, capsule opening, error/404, and email copy.

**Tech Stack:** Next.js App Router, React context, TypeScript dictionaries, localStorage, existing Tailwind/CSS.

---

### Task 1: RED Test

**Files:**
- Create: `tests/i18n-static.test.mjs`

- [x] **Step 1: Write a static failing test**

Check that `src/lib/i18n.tsx` exists, supports `de/en/ar`, sets Arabic direction to `rtl`, and that the app layout mounts `I18nProvider` plus `LanguageSwitcher`.

- [x] **Step 2: Run test to verify failure**

Run: `node tests/i18n-static.test.mjs`
Expected: FAIL before implementation.

### Task 2: Core I18n

**Files:**
- Create: `src/lib/i18n.tsx`
- Create: `src/components/LanguageSwitcher.tsx`
- Modify: `src/app/layout.tsx`

- [x] **Step 1: Add dictionaries**
- [x] **Step 2: Add provider and `useI18n` hook**
- [x] **Step 3: Add switcher to root layout**
- [x] **Step 4: Set `<html lang>` and `dir` at runtime**

### Task 3: Product Surfaces

**Files:**
- Modify: `src/app/page.tsx`
- Modify: `src/app/auth/page.tsx`
- Modify: `src/app/dashboard/page.tsx`
- Modify: `src/app/capsule/new/CapsuleEditorContent.tsx`
- Modify: `src/app/capsule/[id]/page.tsx`
- Modify: `src/components/ritual/TimeKeyRitual.tsx`

- [x] **Step 1: Translate main visible copy**
- [x] **Step 2: Keep brand/product flow unchanged**
- [x] **Step 3: Preserve the existing app layout and behavior**

### Task 4: Emails and Verification

**Files:**
- Modify: `src/lib/email.ts`
- Modify: `src/lib/email-templates.ts`
- Modify: `tests/i18n-static.test.mjs`

- [x] **Step 1: Add Arabic email copy where language is already supported**
- [x] **Step 2: Run static i18n test**
- [x] **Step 3: Run existing ritual test**
- [x] **Step 4: Run build and browser smoke checks**
