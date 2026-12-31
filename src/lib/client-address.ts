import { isIP } from "node:net";

/**
 * The visitor's address as Vercel saw it, or null when it is not known. Only headers that
 * Vercel writes itself are read, and only when running there: anywhere else a visitor
 * could send them.
 */
export function clientAddress(
  headers: Pick<Headers, "get">,
  onVercel = Boolean(process.env.VERCEL),
): string | null {
  if (!onVercel) return null;
  for (const name of ["x-vercel-forwarded-for", "x-real-ip"]) {
    const value = headers.get(name)?.trim();
    if (value && isIP(value)) return value;
  }
  return null;
}

/**
 * Groups an address by who is likely behind it: one IPv4 address, or the /64 network an
 * IPv6 visitor can pick any address from.
 */
export function addressKey(address: string): string {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  if (mapped) return mapped[1];
  if (!address.includes(":")) return address;
  const [head, tail] = address.toLowerCase().split("::");
  const groups = head ? head.split(":") : [];
  if (tail !== undefined) {
    const rest = tail ? tail.split(":") : [];
    while (groups.length + rest.length < 8) groups.push("0");
    groups.push(...rest);
  }
  return groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":");
}
