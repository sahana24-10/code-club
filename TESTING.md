# Authentication milestone verification

## What was tested

The official Supabase JavaScript SDK was exercised in an isolated Chrome browser against **simulated API responses**, not a live Supabase project. 43 browser assertions passed with no page runtime errors in that run.

Coverage included:

- Guest protection and signed-in redirects.
- Sign-in validation, incorrect-credentials feedback and password visibility.
- Stable trio artwork during input and different artwork on a new visit.
- Session storage, persistent Remember me storage, refresh and sign-out cleanup.
- Signup validation, mismatch errors, password strength, metadata and explicit duplicate-account errors.
- PKCE confirmation-code exchange.
- Generic recovery responses and PKCE reset links opened in a new tab.
- New-password update, sign-out, redirect, and missing/expired recovery links.
- All four auth layouts at 390, 768 and 1024px without horizontal overflow.
- Preserved landing-page buttons and head-only loading transition.

The TypeScript/Vite production build passed before those checks. The final configuration-free build also passed TypeScript and Vite compilation. Nine additional browser assertions passed with no runtime errors: all four authentication pages show setup guidance, unconfigured sign-in cannot authenticate, the mobile layout has no horizontal overflow, account access remains protected, and no authentication requests are sent without configuration.

## Not verified live

No CODE CLUB Supabase project was created or configured. The user chose delivery with setup instructions. Existing paused, unrelated Supabase projects were not changed. No real account was created; no real verification/reset email was sent; no live email-delivery or real-password change was tested.

Configure the public project URL/key, email provider, redirects and SMTP as described in README.md, then complete its real-service checklist with a test inbox you control. Mocked verification and recovery tests prove the client wiring, not live backend operation.

The application contains no mocked or hardcoded login logic. Test mocks are external to the downloadable app.
