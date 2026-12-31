/**
 * Only same-origin paths may be used as a post-login destination. The value goes through
 * the URL parser because it drops tabs and newlines and reads "\\" as "/", so "/\t/host"
 * would pass a plain prefix check and still lead to another site.
 */
export function safeReturnTo(value: string | null | undefined): string {
  const origin = "http://return.invalid";
  if (!value?.startsWith("/") || !URL.canParse(value, origin)) return "/";
  const url = new URL(value, origin);
  const path = url.pathname + url.search + url.hash;
  return url.origin === origin && !path.startsWith("//") ? path : "/";
}
