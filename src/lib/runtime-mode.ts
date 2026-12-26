/** True inside a Cloudflare Worker. The runtime sets this itself, so no setting can hide it. */
export function onCloudflare(): boolean {
  return globalThis.navigator?.userAgent === "Cloudflare-Workers";
}

export function isHosted(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.VERCEL) || onCloudflare();
}

/**
 * Demo accounts and file-based account storage exist for local development only.
 * They must never be reachable on a hosted deployment.
 */
export function isDemoMode(env: NodeJS.ProcessEnv = process.env): boolean {
  if (isHosted(env)) return false;
  return env.NODE_ENV !== "production" || env.AVORRIA_DEMO_MODE === "1";
}

/** Customer accounts stay closed on hosted deployments until they are stored in the database. */
export const ACCOUNTS_CLOSED_MESSAGE =
  "Online accounts aren't open yet. You can still book a visit without one.";
