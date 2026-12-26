import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default {
  // No page cache on purpose: changes made in Admin show straight away, with no extra storage to set up.
  ...defineCloudflareConfig(),
  // "pnpm run build" runs this whole tool, so it must call Next directly or it would go round in circles.
  buildCommand: "npx next build",
};
