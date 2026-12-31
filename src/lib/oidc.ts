import "server-only";

import * as client from "openid-client";
import { env } from "@/env";
import type { Session } from "@/lib/session";
import { visitorHeaders } from "@/lib/visitor-headers";

// Requests to realm-api hold up the page being opened, so they give up sooner than the
// library's 30 seconds
const TIMEOUT_SECONDS = 10;

// How long an expired session survives failed refreshes, e.g. while realm-api restarts
const OUTAGE_GRACE_MS = 10 * 60_000;

/** Names the visitor to realm-api, and to no other host the configuration may point at. */
const visitorFetch: client.CustomFetch = async (url, options) => {
  const { origin } = new URL(url);
  const visitor =
    origin === new URL(env.OIDC_ISSUER).origin ? await visitorHeaders() : {};
  // The library checks the status
  // react-doctor-disable-next-line react-doctor/no-fetch-response-used-without-status-check
  return fetch(url, {
    ...options,
    headers: { ...options.headers, ...visitor },
    cache: "no-store",
    redirect: "manual",
  } as RequestInit);
};

let configPromise: Promise<client.Configuration> | null = null;

/** The app's own OIDC client configuration, discovered once per server instance. */
export function oidcConfig(): Promise<client.Configuration> {
  if (!configPromise) {
    const issuer = new URL(env.OIDC_ISSUER);
    configPromise = client
      .discovery(
        issuer,
        env.NOTES_CLIENT_ID,
        { id_token_signed_response_alg: "EdDSA" },
        client.ClientSecretBasic(env.NOTES_CLIENT_SECRET),
        {
          timeout: TIMEOUT_SECONDS,
          execute:
            issuer.protocol === "http:" ? [client.allowInsecureRequests] : [],
        },
      )
      .then((config) => {
        // Set only now, because every visitor shares the discovery above
        config[client.customFetch] = visitorFetch;
        return config;
      })
      .catch((error: unknown) => {
        configPromise = null;
        throw error;
      });
  }
  return configPromise;
}

export const redirectUri = () => `${env.NEXT_PUBLIC_APP_URL}/auth/callback`;
export const signedOutUri = () => `${env.NEXT_PUBLIC_APP_URL}/signed-out`;

type TokenSet = client.TokenEndpointResponse &
  client.TokenEndpointResponseHelpers;

/** Builds the session from a token response, keeping the previous refresh token if none was issued. */
export async function sessionFromTokens(
  tokens: TokenSet,
  previous?: Session,
): Promise<Session> {
  const config = await oidcConfig();
  const claims = tokens.claims();
  const sub = claims?.sub ?? previous?.sub;
  if (!sub) throw new Error("token response carried no subject");
  // The refresh token has already rotated by now, so losing the session over a failed
  // profile lookup would sign the user out; a refresh keeps the previous profile instead.
  const userinfo = await client
    .fetchUserInfo(config, tokens.access_token, sub)
    .catch((error: unknown) => {
      if (!previous) throw error;
      return null;
    });
  return {
    sub,
    name: userinfo ? userinfo.name : previous?.name,
    email: userinfo ? userinfo.email : previous?.email,
    username: userinfo ? userinfo.preferred_username : previous?.username,
    accessToken: tokens.access_token,
    accessTokenExpiresAt: Date.now() + (tokens.expiresIn() ?? 300) * 1000,
    refreshToken: tokens.refresh_token ?? previous?.refreshToken,
    idToken: tokens.id_token ?? previous?.idToken ?? "",
  };
}

/**
 * Exchanges the refresh token. Returns null when the grant is no longer valid. When
 * realm-api cannot be reached, the session comes back unchanged for a while, so that a
 * brief outage does not sign anyone out.
 */
export async function refreshSession(
  session: Session,
): Promise<Session | null> {
  if (!session.refreshToken) return null;
  try {
    const tokens = await client.refreshTokenGrant(
      await oidcConfig(),
      session.refreshToken,
    );
    return await sessionFromTokens(tokens, session);
  } catch (error) {
    const refused =
      error instanceof client.ResponseBodyError &&
      error.status < 500 &&
      error.status !== 429;
    const outlived =
      Date.now() > session.accessTokenExpiresAt + OUTAGE_GRACE_MS;
    return refused || outlived ? null : session;
  }
}
