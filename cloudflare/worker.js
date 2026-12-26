import site from "../.open-next/worker.js";

/** Daily jobs. Each schedule here must also be listed under "triggers" in wrangler.jsonc. Times are UTC. */
const JOBS = {
  "0 6 * * *": "/api/cron/office",
  "0 8 * * *": "/api/cron/offers",
};

const worker = {
  fetch: site.fetch,

  async scheduled(event, env, ctx) {
    const path = JOBS[event.cron];
    if (!path) throw new Error(`No job for schedule ${event.cron}`);
    // Optional, as before: with no secret set, nothing is sent.
    if (!env.CRON_SECRET) return console.warn("Daily job skipped: CRON_SECRET isn't set", { path });
    const request = new Request(new URL(path, env.NEXT_PUBLIC_SITE_URL || "https://localhost"), { headers: { authorization: `Bearer ${env.CRON_SECRET}` } });
    const response = await site.fetch(request, env, ctx);
    if (!response.ok) throw new Error(`Daily job ${path} failed with ${response.status}`);
    console.log("Daily job done", { path, result: await response.text() });
  },
};

export default worker;
