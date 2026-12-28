# CODE CLUB — Authentication milestone

The existing React + Vite + TypeScript website, now with Supabase email/password authentication. The landing page, CC logo, learning-space buttons, reactions, trails and head-only loaders are preserved. Authentication pages keep the split-screen layout and use randomly selected original trio artwork.

## Open in VS Code

1. Extract the ZIP.
2. Open the `code-club` folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Run `npm install` (use a current Node.js LTS version).
5. Copy `.env.example` to a new file named `.env` in the same folder as `package.json`.
6. Fill in the two public Supabase settings described below.
7. Run `npm run dev`.
8. Open the exact local address printed by Vite, normally `http://127.0.0.1:5173`.

Without valid Supabase settings, the website still renders and shows a clear setup notice. It does not pretend to sign you in or create accounts.

Run `npm run build` for a production build and `npm run preview` to preview it. Restart Vite after changing `.env`.

## Configure Supabase

### 1. Choose a dedicated project

Create or select the Supabase project intended for CODE CLUB. Do not reuse an unrelated application's project without checking its settings and users first. A paused project must be restored before authentication can work.

### 2. Add public client settings

In your project's Supabase dashboard, locate its Project URL and its publishable API key (or legacy anon key). Copy them into `.env`:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_your_public_key
```

The variable retains the name `VITE_SUPABASE_ANON_KEY` for compatibility; either an enabled publishable key or a legacy public anon key is supported.

**Never use a service-role key or an `sb_secret_` key.** Vite variables are bundled into browser code and are not secrets. The client rejects identifiable service-role/secret keys as an extra safeguard, but correct configuration remains essential. `.env` and `.env.*` are gitignored; `.env.example` is safe to include.

### 3. Enable email authentication and confirmation

In Supabase Authentication settings, enable the Email provider and email/password registrations. Enable email confirmation. This project uses the PKCE email-link flow and is designed and documented with email confirmation enabled.

Set the password minimum to **at least 8 characters** in Supabase as well as in the frontend. Configure stronger password rules, abuse controls and rate limits as appropriate before public use. Browser validation alone is not security.

### 4. Configure Site URL and allowed redirects

In Authentication URL Configuration, set the local Site URL to the exact origin you use in your browser. For the default Vite command, use:

```
http://127.0.0.1:5173
```

Add these exact Redirect URLs:

```
http://127.0.0.1:5173/auth/callback
http://127.0.0.1:5173/reset-password
```

If you use `http://localhost:5173` instead, add that origin's corresponding two paths as well and use the same origin throughout the flow. `localhost` and `127.0.0.1` have separate browser storage. If Vite uses another port, add the matching URLs for that port.

For production, replace these with your real HTTPS origin and the same two paths. Configure your web host to serve `index.html` for application routes such as `/reset-password` and `/account`.

The app generates redirect targets from `window.location.origin`; the origin must be allowlisted in Supabase. Keep confirmation/recovery email templates using Supabase's generated confirmation URL so the PKCE exchange can complete. Custom templates need an equivalent supported flow; do not simply send users to the form without the verification link.

### 5. Configure email delivery

Use your own SMTP provider in Supabase before inviting real students. Supabase's default sender has recipient restrictions and tight limits; a successful API response alone does not prove that an email was delivered. Inspect your project's Authentication logs and email provider logs if a message does not arrive. Check spam folders.

Open verification and reset links in the same browser and on the same origin where the request began. A new tab is supported: PKCE's one-time verifier is stored in localStorage independently of the Remember me preference. A different browser/device, a cleared verifier, an expired link or a previously used link may require a fresh request. Multiple simultaneous email-link requests can replace the previous verifier, so use the newest link.

### 6. Profiles and security

The student's name is saved as `user_metadata.full_name` by Supabase Auth. No public profile table is needed for this milestone, so no database migration is required. **Do not use editable user metadata for authorization or roles.**

If you add a public profiles table later, enable Row Level Security before exposing it. Restrict reads and updates to `auth.uid() = id`, restrict grants to the fields users should edit, and enforce sensitive authorization on the server. Client route protection is a UI convenience, not database protection.

Before a public launch, replace/review the development usage terms at `/terms`, add your real privacy notice, contact details, age/consent requirements, and account-deletion process. The supplied page is development-project information, not legal advice or a compliance assessment.

## Authentication behavior

- **Sign In:** validates email and a nonempty password, shows loading/errors, then uses `signInWithPassword`. Successful sessions lead to `/account` or a safe internal return path.
- **Create Account:** validates name, email, an eight-character minimum, matching confirmation and acceptance of the project usage terms. Supabase stores the name in Auth metadata. A successful registration asks the student to check email.
- **Duplicate emails:** Supabase enforces uniqueness. It may deliberately return an obfuscated success response to prevent account enumeration. The UI therefore gives a generic check-inbox/sign-in message rather than falsely claiming that a duplicate was created. Explicit duplicate-account API errors receive a useful sign-in/reset suggestion.
- **Forgot Password:** calls Supabase recovery and gives the same success wording whether or not the email exists. It does not perform an account lookup.
- **Reset Password:** waits for a Supabase recovery session, validates the new password and confirmation, updates it through Supabase, signs out locally and returns to Sign In. Invalid/expired/used links show a new-reset-link action.
- **Remember me:** checked sessions use localStorage; unchecked sessions use sessionStorage and are tab-scoped. Supabase manages session and refresh tokens. Passwords are never stored by application code. Browser session-restore features can restore tab data, so use Sign Out on shared devices.
- **Sign Out:** signs out the current browser session through Supabase. This is not a global sign-out of every device.
- **Protected routes:** `/account` waits for authentication before displaying account content. It redirects guests to Sign In and redirects recovery sessions to password reset. Public landing and coming-soon learning routes remain accessible to preserve the approved milestone.
- **Guest routes:** already signed-in users are redirected away from Sign In and Create Account. Account/recovery redirects are separated to avoid loops.

## Project map

```
src/
  lib/supabase.ts                Public configuration and SDK session storage
  context/AuthContext.tsx       Session initialization, auth events and logout
  hooks/useAuth.ts              Shared auth state
  hooks/useAuthForm.ts          Request locking, busy/error state
  features/auth/api.ts          Supabase authentication calls
  features/auth/validation.ts   Form validation, strength and safe error messages
  components/auth/              Shared layout, trio art, fields, guards and menu
  pages/SignIn.tsx
  pages/SignUp.tsx
  pages/ForgotPassword.tsx
  pages/ResetPassword.tsx
  pages/AuthCallback.tsx
  pages/Account.tsx
  styles/auth.css               Scoped auth-page styling
```

## Routes

`/`, `/sign-in`, `/create-account` (also `/sign-up`), `/forgot-password`, `/reset-password`, `/auth/callback`, `/account`, `/terms`, `/about`, `/reviews`, `/contact`, and the three `/spaces/...` coming-soon routes.

## Artwork and design

Auth artwork comes only from `public/assets/characters/trio/`: `random.png`, `random(2).png`, `celebrating.png`, and `random(3).png`. The selected image is stable while a form is being filled in. A new authentication-page visit chooses a random image different from the most recent image in that tab. Change this list in `AuthCharacter.tsx` to use other supplied trio images.

Images use `object-fit: contain`; their source artwork, aspect ratios and existing backgrounds/transparency are preserved. No replacement characters were generated. Individual images remain in use on the already-approved landing page and loaders. The original supplied artwork is third-party material; confirm the rights before public/commercial distribution.

The cream foundation, existing split layout, heading style, stronger pink/blue/green/lavender accents, selected 2px borders, focus feedback and reduced-motion support are implemented in `auth.css`. Landing-page styling is not replaced.

## Testing the real service

After configuring your own live project and a test email you control:

1. Register a new test user and verify the email link.
2. Sign in with the new user; verify the saved name and account menu.
3. Refresh and confirm the session remains active.
4. Sign out and sign in again with Remember me checked and unchecked.
5. Request a reset email; open the newest link in the same browser/origin.
6. Update the password and sign in with it; the previous password should fail.
7. Test invalid credentials, empty fields, mismatched confirmation, duplicate signup, and expired/used links.
8. Visit `/account` while signed out; verify it redirects without exposing account content.
9. Check mobile/tablet layouts, keyboard access, password visibility controls and reduced motion.

A mocked API browser test is not proof of a live Supabase signup, email delivery or password reset. See `TESTING.md` for what was actually verified for this delivery.
