# Product Text And Language

## Languages

The app must support:

- German (`de`) - default and primary for Alaa.
- Arabic (`ar`) - RTL, not just translated fragments.
- English (`en`) - global fallback.

When language changes, the whole visible page should change, including:

- Headings.
- Buttons.
- Empty states.
- Form labels.
- Error messages.
- Ritual instructions.
- Navigation/tabs.
- Footer text.

## Voice

Use simple, warm, direct language. The app speaks like a calm person, not a corporation.

Good:

- "Was moechtest du deinem zukuenftigen Ich mitgeben?"
- "Deine Zeitkapsel wurde versiegelt."
- "Noch nicht. Diese Kapsel wartet auf ihren Tag."

Bad:

- "vNext in Progress"
- "Brand Experience Layer"
- "Cutting-edge cinematic workflow"
- "Roadmap"

## Product Terms

Preferred German:

- Zeitkapsel
- Versiegeln
- Aufschliessen
- Digitaler Schluessel
- An dein zukuenftiges Ich

Avoid switching back to "Brief" everywhere if the screen represents the saved product object. "Brief" is fine inside emotional copy, but the app object is a Zeitkapsel.

## Arabic

Arabic pages need `dir="rtl"` and should not show punctuation flipped awkwardly at the start of German/English text. If Arabic text is missing, add it to the i18n dictionary instead of mixing languages.
