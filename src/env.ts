import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const isLocal = (hostname: string) =>
  ["localhost", "127.0.0.1", "[::1]"].includes(hostname);

/** Tokens and notes travel to these addresses, so only this computer may use http. */
const siteUrl = z.url().refine((value) => {
  const { protocol, hostname } = new URL(value);
  return protocol === "https:" || (protocol === "http:" && isLocal(hostname));
}, "must start with https:// unless it is on localhost");

export const env = createEnv({
  server: {
    // realm-api base URL; it is also the OIDC issuer.
    OIDC_ISSUER: siteUrl.default("http://localhost:8080"),
    NOTES_CLIENT_ID: z.string().min(1).default("realm-notes"),
    NOTES_CLIENT_SECRET: z.string().min(1),
    // 64 hex characters; encrypts the session cookie.
    SESSION_SECRET: z
      .string()
      .regex(/^[0-9a-f]{64}$/i, "must be 64 hex characters"),
    // Where people manage their Realm account
    ACCOUNTS_URL: siteUrl.default("https://accounts.irvanma.eu.org"),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
  },
  client: {
    NEXT_PUBLIC_APP_URL: siteUrl.default("http://localhost:3003"),
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
});
