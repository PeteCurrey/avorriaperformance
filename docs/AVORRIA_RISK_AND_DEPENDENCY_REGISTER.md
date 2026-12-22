# AVORRIA — Risk and Dependency Register

| ID | Risk / Dependency | Impact | Mitigation |
|---|---|---|---|
| R-01 | No live payment gateway (Stripe) configured yet | Cannot collect deposits or recurring membership payments | Booking flow operates as appointment request; memberships clearly labelled as proposed plans pending commercial approval; no card charges attempted |
| R-02 | No live calendar/dispatch API configured | Cannot show real-time technician availability | Collect preferred date/time window and state clearly that appointments are confirmed by dispatch review |
| R-03 | Provisional photography assets | Launch imagery must not misrepresent unverified equipment or fake credentials | Maintain `src/data/assets.ts` and `docs/AVORRIA_ASSET_REGISTER.md` so all provisional assets are cleanly swapped for commissioned photography |
| R-04 | Specialist capability & insurance verification | Advertising unverified suspension damper or e-bike diagnostics creates liability | Separate routine servicing from specialist tiers in `services.ts` with `capabilityVerified` / `requiresApproval` flags and explicit scope disclaimers |
| R-05 | Thin/duplicate geographic pages | SEO penalty and poor user trust | Populate all 8 South Yorkshire & East Midlands pages with distinct local riding context, postcode coverage, travel zone pricing, and workshop access notes |
| R-06 | Database & auth not yet provisioned | Cannot deploy live customer portal/admin without Supabase/Postgres | Provide complete typed domain models and PostgreSQL RLS migration SQL ready to apply when Supabase is linked |
