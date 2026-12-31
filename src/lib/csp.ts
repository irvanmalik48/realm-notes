/**
 * The page's Content-Security-Policy. Scripts run only with the request's nonce, so markup
 * that slips into a page cannot run code. Inline styles stay allowed: formulas are laid out
 * with style attributes, which nonces do not cover.
 */
export function contentSecurityPolicy(
  nonce: string,
  { api, development }: { api: string; development: boolean },
): string {
  return [
    "default-src 'self'",
    // React rebuilds server error stacks with eval in development only
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    // Notes may show pictures from any https address besides their own
    "img-src 'self' blob: data: https:",
    "font-src 'self' data:",
    // The browser only talks to this app, which talks to realm-api from its server
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    // Browsers check redirects after a form too, and signing out goes through realm-api
    `form-action 'self' ${api}`,
    "frame-ancestors 'none'",
  ].join("; ");
}
