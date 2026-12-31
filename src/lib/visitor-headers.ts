import "server-only";

import { headers } from "next/headers";
import { env } from "@/env";
import { clientAddress } from "@/lib/client-address";

/** The credentials of this app's own OIDC client. */
const basicAuth = () =>
  `Basic ${Buffer.from(
    `${encodeURIComponent(env.NOTES_CLIENT_ID)}:${encodeURIComponent(env.NOTES_CLIENT_SECRET)}`,
  ).toString("base64")}`;

/**
 * Tells realm-api whose request this is, so that its limits count visitors rather than this
 * server. It believes the address only next to the credentials of an app it knows.
 * Only for requests to realm-api itself, and never for an answer that visitors share.
 */
export async function visitorHeaders(): Promise<Record<string, string>> {
  const address = clientAddress(await headers());
  if (!address) return {};
  return { "X-Realm-Client-IP": address, "X-Realm-Client-Auth": basicAuth() };
}
