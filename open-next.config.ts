import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No page cache on purpose: changes made in Admin show straight away, with no extra storage to set up.
export default defineCloudflareConfig();
