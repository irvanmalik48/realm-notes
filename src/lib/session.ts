import "server-only";

import { EncryptJWT, jwtDecrypt } from "jose";
import { env } from "@/env";

// The app keeps its tokens in an encrypted, HttpOnly cookie (A256GCM, key from
// SESSION_SECRET), so nothing readable by browser scripts ever holds a credential.

export type Session = {
  sub: string;
  name?: string;
  email?: string;
  username?: string;
  accessToken: string;
  accessTokenExpiresAt: number;
  refreshToken?: string;
  idToken: string;
};

export type LoginFlow = {
  codeVerifier: string;
  state: string;
  nonce: string;
  returnTo: string;
};

const secure = env.NEXT_PUBLIC_APP_URL.startsWith("https://");
const prefix = secure ? "__Host-" : "";

export const SESSION_COOKIE = `${prefix}realm_notes_session`;
export const FLOW_COOKIE = `${prefix}realm_notes_flow`;

export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;
export const FLOW_MAX_AGE = 10 * 60;

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure,
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

const key = Uint8Array.from(
  env.SESSION_SECRET.match(/../g)?.map((byte) => Number.parseInt(byte, 16)) ??
    [],
);

export async function seal(
  payload: Session | LoginFlow,
  maxAge: number,
): Promise<string> {
  return new EncryptJWT({ data: payload })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .encrypt(key);
}

export async function unseal<T extends Session | LoginFlow>(
  value: string | undefined,
): Promise<T | null> {
  if (!value) return null;
  try {
    const { payload } = await jwtDecrypt(value, key);
    return (payload.data as T) ?? null;
  } catch {
    return null;
  }
}
