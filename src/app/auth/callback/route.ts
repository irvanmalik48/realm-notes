import { type NextRequest, NextResponse } from "next/server";
import * as client from "openid-client";
import { env } from "@/env";
import { oidcConfig, redirectUri, sessionFromTokens } from "@/lib/oidc";
import {
  cookieOptions,
  FLOW_COOKIE,
  type LoginFlow,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  seal,
  unseal,
} from "@/lib/session";

export async function GET(request: NextRequest) {
  const flow = await unseal<LoginFlow>(request.cookies.get(FLOW_COOKIE)?.value);
  if (!flow) {
    return NextResponse.redirect(
      new URL("/auth/sign-in", env.NEXT_PUBLIC_APP_URL),
    );
  }

  // Rebuild the callback URL on the registered redirect URI so a proxy's internal host
  // never leaks into the token request.
  const current = new URL(redirectUri());
  current.search = new URL(request.url).search;

  let session: Awaited<ReturnType<typeof sessionFromTokens>>;
  try {
    const tokens = await client.authorizationCodeGrant(
      await oidcConfig(),
      current,
      {
        pkceCodeVerifier: flow.codeVerifier,
        expectedState: flow.state,
        expectedNonce: flow.nonce,
        idTokenExpected: true,
      },
    );
    session = await sessionFromTokens(tokens);
  } catch {
    const failed = NextResponse.redirect(
      new URL("/signed-out?error=sign-in-failed", env.NEXT_PUBLIC_APP_URL),
    );
    failed.cookies.set(FLOW_COOKIE, "", cookieOptions(0));
    return failed;
  }

  const response = NextResponse.redirect(
    new URL(flow.returnTo, env.NEXT_PUBLIC_APP_URL),
  );
  response.cookies.set(FLOW_COOKIE, "", cookieOptions(0));
  response.cookies.set(
    SESSION_COOKIE,
    await seal(session, SESSION_MAX_AGE),
    cookieOptions(SESSION_MAX_AGE),
  );
  return response;
}
