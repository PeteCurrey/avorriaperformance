import { onCloudflare } from "@/lib/runtime-mode";

/**
 * The visitor's address, used for rate limits. Cloudflare keeps whatever x-forwarded-for the visitor sent
 * and adds to it, so there only cf-connecting-ip can be trusted.
 */
export function ipFrom(headers: Pick<Headers, "get">): string {
  if (onCloudflare()) return headers.get("cf-connecting-ip") || "local";
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export function clientIp(request: Request): string {
  return ipFrom(request.headers);
}
