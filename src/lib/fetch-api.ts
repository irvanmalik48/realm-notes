import "server-only";

import { env } from "@/env";

const TIMEOUT_MS = 10_000;
const UPLOAD_TIMEOUT_MS = 30_000;

/**
 * Sends a request to realm-api. It gives up on a stalled answer, never follows a redirect
 * with credentials in hand, and refuses a path whose "." or ".." segments would reach
 * another endpoint than the one the caller wrote.
 */
export async function fetchApi(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const url = new URL(`${env.OIDC_ISSUER}${path}`);
  if (!url.pathname.endsWith(path.split("?")[0]))
    throw new Error("unexpected realm-api path");
  return fetch(url, {
    ...init,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(
      init?.body instanceof FormData ? UPLOAD_TIMEOUT_MS : TIMEOUT_MS,
    ),
  });
}
