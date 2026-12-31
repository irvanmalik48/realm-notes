import { type NextRequest, NextResponse } from "next/server";
import * as client from "openid-client";
import { env } from "@/env";
import { oidcConfig, redirectUri } from "@/lib/oidc";
import { safeReturnTo } from "@/lib/return-to";
import { cookieOptions, FLOW_COOKIE, FLOW_MAX_AGE, seal } from "@/lib/session";

// Starts this app's sign-in: PKCE, state and nonce are kept in a short-lived
// encrypted cookie and checked again in /auth/callback.
export async function GET(request: NextRequest) {
  const params = new URL(request.url).searchParams;
  // safeReturnTo only lets same-origin paths through
  // react-doctor-disable-next-line react-doctor/url-prefilled-privileged-action
  const returnTo = safeReturnTo(params.get("returnTo"));
  const codeVerifier = client.randomPKCECodeVerifier();
  const state = client.randomState();
  const nonce = client.randomNonce();

  let config: client.Configuration;
  try {
    config = await oidcConfig();
  } catch (error) {
    console.error("Sign-in is unavailable:", error);
    return NextResponse.redirect(
      new URL("/signed-out?error=unavailable", env.NEXT_PUBLIC_APP_URL),
    );
  }

  const authorizationUrl = client.buildAuthorizationUrl(config, {
    redirect_uri: redirectUri(),
    scope: "openid profile email offline_access",
    code_challenge: await client.calculatePKCECodeChallenge(codeVerifier),
    code_challenge_method: "S256",
    state,
    nonce,
  });

  const response = NextResponse.redirect(authorizationUrl);
  response.cookies.set(
    FLOW_COOKIE,
    await seal({ codeVerifier, state, nonce, returnTo }, FLOW_MAX_AGE),
    cookieOptions(FLOW_MAX_AGE),
  );
  return response;
}
