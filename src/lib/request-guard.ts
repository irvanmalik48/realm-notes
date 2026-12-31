const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Whether a request that changes something may have been sent by another site. SameSite
 * cookies do not cover this: the other apps on irvanma.eu.org count as the same site, so
 * the browser attaches this app's cookies to requests they make. Browsers always send at
 * least one of these headers with a write, so a request with neither is refused.
 */
export function isForgedWrite(
  method: string,
  headers: Pick<Headers, "get">,
  ownOrigin: string,
): boolean {
  if (SAFE_METHODS.has(method)) return false;
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite !== "same-origin";
  return headers.get("origin") !== ownOrigin;
}
