# Visual Polish & Design System Upgrade — 2026-06-19

## Vision
Transform "Message Future Me" into a **visually cohesive, premium experience**. Every pixel the user sees must be 1A quality. No breaking changes to functionality — only aesthetic upgrades.

## Scope: User-Facing Visuals Only
- Landing page (hero, features, quote, CTA sections)
- Authentication flow (login, magic link pages)
- Dashboard (capsule list, cards)
- Editor (toolbar, form fields, mood/font pickers)
- Ritual animation (seal/unlock experience)
- All typography, colors, spacing, shadows, interactions

---

## Design System: Consolidated Palette

### 1. **Color Palette**
```css
/* Brand Core (Burgundy) */
--brand-dark: #5A1E24;
--brand-primary: #722F37;
--brand-light: #8B3A44;

/* Neutrals (Warm Tones) */
--neutral-bg: #F9F3E6;        /* Page backgrounds */
--neutral-surface: #FDF8F7;   /* Cards, surfaces */
--neutral-border: #EDE4D8;    /* Subtle borders */
--neutral-text: #1C1917;      /* Primary text */
--neutral-text-muted: #6B5B4F; /* Secondary text */

/* Accents */
--accent-gold: #D4A574;
--accent-success: #10B981;
--accent-error: #EF4444;
--accent-warning: #F59E0B;
```

### 2. **Typography System**
- **Headings:** Cormorant Garamond (serif)
- **Body:** Inter (sans-serif)
- **Code:** Courier Prime (monospace)
- Responsive sizes via clamp()

### 3. **Spacing & Layout**
- Consistent horizontal padding: `px-6 md:px-8 lg:px-12`
- Vertical rhythm based on 8px grid
- No inline styles — all via className

### 4. **Component Standards**
- Buttons: rounded-2xl, shadow-md, hover:shadow-lg, transition
- Cards: rounded-2xl, border-neutral-border, shadow-sm
- Inputs: focus:ring-brand-primary, border-neutral-border
- Text: text-neutral-text, text-neutral-text-muted for secondary

### 5. **Animations**
- Consistent easing: cubic-bezier(0.16, 1, 0.3, 1)
- Use transform + opacity for performance
- Ritual component optimized but kept as-is

---

## Pages to Polish (Priority Order)

1. **Landing Page** → Hero, features, quote, CTAs
2. **Auth Pages** → Login, magic link verification
3. **Editor** → Capsule form, toolbar, pickers
4. **Dashboard** → Capsule cards, list
5. **Ritual** → Seal/unlock animation audit

---

## Implementation
- ✅ Update globals.css with new color system
- ✅ Remove all hardcoded colors and inline styles
- ✅ Polish each page component-by-component
- ✅ Ensure mobile responsiveness
- ✅ One commit per major section

## Success = Premium Visual Quality
All user-facing elements meet design standards. No functionality changes.
