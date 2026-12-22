# AVORRIA — Implementation Handover

## Running Locally
```bash
pnpm install
pnpm dev
```

## Key Extension Points
1. **Service Pricing & Copy:** Edit `src/data/services.ts` (`SERVICE_CATALOGUE` and `PRICING_SNAPSHOT_ITEMS`).
2. **Coverage Zones & Postcodes:** Edit `src/data/areas.ts` (`SERVICE_AREAS`).
3. **Commissioned Photography:** Replace files in `public/images/` and update metadata in `src/data/assets.ts`.
4. **Supabase & Stripe Activation:**
   - Apply `supabase/migrations/0001_avorria_core_schema.sql` to your Supabase project.
   - Replace `src/lib/store.ts` file persistence with Supabase server-side client inserts.
   - Configure Stripe Checkout / Subscriptions before enabling live deposits or `Avorria Care` recurring billing.
