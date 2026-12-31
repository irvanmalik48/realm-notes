import { type NextRequest, NextResponse } from "next/server";
import { env } from "@/env";
import { contentSecurityPolicy } from "@/lib/csp";
import { refreshSession } from "@/lib/oidc";
import { isForgedWrite } from "@/lib/request-guard";
import {
  cookieOptions,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  type Session,
  seal,
  unseal,
} from "@/lib/session";

const REFRESH_MARGIN_MS = 60_000;

const isPublic = (path: string) =>
  path.startsWith("/auth/") || path === "/signed-out";

/** Routes that scripts and images load, where a redirect to a sign-in page makes no sense. */
const isData = (path: string) => /^\/(?:api|images)\//.test(path);

function signedOut(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  let response: NextResponse;
  if (isData(pathname)) {
    response = NextResponse.json({ error: "Signed out" }, { status: 401 });
  } else {
    const url = new URL("/auth/sign-in", request.url);
    url.searchParams.set("returnTo", pathname + search);
    response = NextResponse.redirect(url);
  }
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
  return response;
}

/** Renders the page with a policy of its own; Next.js puts the nonce on its scripts. */
function render(request: NextRequest) {
  if (isData(request.nextUrl.pathname))
    return NextResponse.next({ request: { headers: request.headers } });
  const policy = contentSecurityPolicy(btoa(crypto.randomUUID()), {
    api: new URL(env.OIDC_ISSUER).origin,
    development: env.NODE_ENV === "development",
  });
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

// Everything needs a session except signing in and out. The proxy also refuses writes sent
// by other sites and keeps the access token fresh. A refreshed session is written both to
// the response and to the forwarded request, so the page renders with it.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const own = new URL(env.NEXT_PUBLIC_APP_URL).origin;
  if (isForgedWrite(request.method, request.headers, own))
    return NextResponse.json(
      { error: "Cross-site request refused" },
      { status: 403 },
    );
  if (isPublic(pathname)) return render(request);

  const session = await unseal<Session>(
    request.cookies.get(SESSION_COOKIE)?.value,
  );
  if (!session) return signedOut(request);
  if (session.accessTokenExpiresAt - Date.now() > REFRESH_MARGIN_MS)
    return render(request);

  const refreshed = await refreshSession(session);
  if (!refreshed) return signedOut(request);

  const sealed = await seal(refreshed, SESSION_MAX_AGE);
  request.cookies.set(SESSION_COOKIE, sealed);
  const response = render(request);
  response.cookies.set(SESSION_COOKIE, sealed, cookieOptions(SESSION_MAX_AGE));
  return response;
}

export const config = {
  // Everything but static files, which need neither a session nor a policy
  matcher: [
    "/((?!_next/static|_next/image|favicon|apple-touch-icon\\.png$).*)",
  ],
};
