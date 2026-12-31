import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import * as client from "openid-client";
import { env } from "@/env";
import { oidcConfig, signedOutUri } from "@/lib/oidc";
import {
  cookieOptions,
  SESSION_COOKIE,
  type Session,
  unseal,
} from "@/lib/session";

const leave = (to: URL) =>
  NextResponse.redirect(to, {
    status: 303,
    headers: { "Clear-Site-Data": '"cache"' },
  });

// Only this site's own form may sign someone out. Ends the SSO session at the provider
// too, which revokes every token issued in it, and drops the notes' images that the browser
// has cached.
export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(env.NEXT_PUBLIC_APP_URL).origin)
    return new NextResponse("Sign out from the app itself.", {
      status: 403,
    });

  const store = await cookies();
  const session = await unseal<Session>(store.get(SESSION_COOKIE)?.value);
  store.set(SESSION_COOKIE, "", cookieOptions(0));

  if (!session) return leave(new URL("/signed-out", env.NEXT_PUBLIC_APP_URL));
  try {
    const endSession = client.buildEndSessionUrl(await oidcConfig(), {
      id_token_hint: session.idToken,
      post_logout_redirect_uri: signedOutUri(),
    });
    return leave(endSession);
  } catch (error) {
    // This app's own session is gone either way
    console.error("Could not end the Realm session:", error);
    return leave(new URL("/signed-out", env.NEXT_PUBLIC_APP_URL));
  }
}
