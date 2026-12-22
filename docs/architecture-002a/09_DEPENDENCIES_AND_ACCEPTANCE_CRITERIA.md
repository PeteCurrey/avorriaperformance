# 09 — Dependencies and Acceptance Criteria

## External Dependencies
- **Supabase:** Project URL, anon key, and service-role key for remote Postgres + RLS cutover.
- **Stripe:** Live/test secret key and webhook signing secret for recurring memberships, service plans, and paid events.
- **Email / Dispatch Provider:** Transactional email (e.g. Resend/Postmark) for booking confirmations and ownership transfer acceptance links.

## Acceptance Criteria Status
- Locked matte graphite & muted sage design system across all routes: **Met**
- Zero legacy `#ED5B35` / `#F7F7F5` tokens in `src/`: **Met**
- Canonical route strategy without duplicate competing pages: **Met**
- TypeScript `tsc --noEmit` (`0` errors): **Met**
- Automated unit, integration & security tests (`13 / 13` passing): **Met**
- Responsive Playwright E2E across Desktop, Tablet & Mobile (`9 / 9` passing): **Met**
- Production `next build` (`58 / 58` routes): **Met**
