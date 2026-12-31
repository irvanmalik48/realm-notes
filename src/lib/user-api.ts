import "server-only";

import { currentSession } from "@/lib/current-session";
import { fetchApi } from "@/lib/fetch-api";
import { createLimiter, waitMessage } from "@/lib/rate-limit";
import { visitorHeaders } from "@/lib/visitor-headers";

export type ApiFailure = {
  ok: false;
  status: number;
  error: string;
  /** Names the reason, for the few errors that need more than showing a message. */
  code?: string;
  /** Seconds to wait before trying again. */
  retryAfter?: number;
};
export type ApiResult<T> = { ok: true; data: T } | ApiFailure;

/** Per user: everything asked of realm-api on their behalf, images included. */
const userLimiter = createLimiter({ max: 600, windowMs: 60_000 });

const signedOut: ApiFailure = {
  ok: false,
  status: 401,
  error: "You are signed out.",
};

/** Sends a request to realm-api as the signed-in user and returns its successful answer. */
export async function userFetch(
  path: string,
  init?: RequestInit,
): Promise<ApiResult<Response>> {
  const session = await currentSession();
  if (!session) return signedOut;
  const wait = userLimiter.hit(session.sub);
  if (wait)
    return {
      ok: false,
      status: 429,
      error: waitMessage(wait),
      retryAfter: wait,
    };

  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${session.accessToken}`);
  for (const [name, value] of Object.entries(await visitorHeaders()))
    headers.set(name, value);
  if (typeof init?.body === "string")
    headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetchApi(path, { ...init, headers });
  } catch {
    return {
      ok: false,
      status: 503,
      error: "Your notes cannot be reached right now. Try again in a moment.",
    };
  }
  if (response.ok) return { ok: true, data: response };
  // The session was ended elsewhere, such as by a password change on another device
  if (response.status === 401) return signedOut;

  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  };
  if (response.status === 429) {
    const retryAfter = Number(response.headers.get("retry-after")) || 60;
    return {
      ok: false,
      status: 429,
      error: waitMessage(retryAfter, body.error),
      retryAfter,
    };
  }
  return {
    ok: false,
    status: response.status,
    error: body.error ?? `Request failed (${response.status})`,
    code: body.code,
  };
}

/** Like userFetch, for answers in JSON. */
export async function userApi<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  const result = await userFetch(path, init);
  if (!result.ok) return result;
  try {
    return { ok: true, data: (await result.data.json()) as T };
  } catch {
    return {
      ok: false,
      status: 502,
      error: "realm-api returned an unexpected response.",
    };
  }
}

/** Passes a failure on to the browser. */
export function failureResponse({
  status,
  error,
  code,
  retryAfter,
}: ApiFailure): Response {
  return Response.json(
    { error, code },
    {
      status,
      headers: retryAfter ? { "Retry-After": String(retryAfter) } : undefined,
    },
  );
}
