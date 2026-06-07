# Release Checklist

## Product

- [ ] Home page says what the app is without random extra concepts.
- [ ] Dashboard tabs/pages are present.
- [ ] FAQ exists.
- [ ] Privacy page exists.
- [ ] Auth, reset password, 404, and error pages match the brand.
- [ ] Time capsule wording is consistent.

## Ritual

- [ ] Sealing requires wax before key.
- [ ] Opening feels like key/lock, not a generic page reveal.
- [ ] Motion is smooth and does not block usability.
- [ ] Sound is optional/subtle.

## Language

- [ ] German complete.
- [ ] Arabic complete and RTL.
- [ ] English complete.
- [ ] Language switch updates the whole visible screen.

## Functionality

- [ ] Magic link/auth screen works.
- [ ] Capsule creation works.
- [ ] Image upload works.
- [ ] Voice memo recording or playback works.
- [ ] Dashboard displays capsules and media indicators.
- [ ] Delivery/opening demo works.
- [ ] Supabase storage bucket is private and configured.

## Verification

- [ ] `npm run test:static`
- [ ] `npm run build`
- [ ] clean restart on port 8080
- [ ] `npm run test:e2e`
- [ ] `npm run test:visual`
- [ ] Browser screenshots saved
- [ ] Secret scan clean
