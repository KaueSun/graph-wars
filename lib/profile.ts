export type AccountProfile = {
  userId: string;
  displayName: string;
  email: string;
  provider: "GitHub" | "E-mail";
  createdAt: number;
  updatedAt: number;
};
export type GuestProfile = {
  id: string;
  displayName: string;
  expiresAt: number;
};
export function safeReturnTo(value: unknown, fallback = "/") {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    /[\\\r\n]/.test(value)
  )
    return fallback;
  try {
    const url = new URL(value, "https://graph-wars.local");
    return url.origin === "https://graph-wars.local"
      ? url.pathname + url.search + url.hash
      : fallback;
  } catch {
    return fallback;
  }
}

/** Display names are deliberately not unique. Ownership always uses userId. */
export function validateDisplayName(value: unknown): string {
  if (typeof value !== "string") throw new Error("Informe um nome válido.");
  if (/[\p{Cc}\p{Cf}]/u.test(value))
    throw new Error("O nome contém caracteres de controle não permitidos.");
  const name = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  if ([...name].length < 1 || [...name].length > 24)
    throw new Error("Use entre 1 e 24 caracteres no nome.");
  return name;
}

export function isSameOriginMutation(request: Request): boolean {
  const origin = request.headers.get("origin");
  const url = new URL(request.url);
  let sameOrigin = origin === url.origin;
  // Next's Node server can expose an internal hostname in request.url.
  // Browser-supplied Host still names the requested public origin.
  if (origin && !sameOrigin) {
    try {
      const supplied = new URL(origin);
      sameOrigin =
        supplied.host === request.headers.get("host") &&
        supplied.protocol === url.protocol;
    } catch {
      return false;
    }
  }
  return (
    sameOrigin &&
    request.headers.get("content-type")?.split(";")[0].trim() ===
      "application/json"
  );
}
