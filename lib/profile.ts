export type AccountProfile = {
  userId: string;
  displayName: string;
  email: string;
  provider: "ChatGPT";
  createdAt: number;
  updatedAt: number;
};
export type GuestProfile = {
  id: string;
  displayName: string;
  expiresAt: number;
};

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
  return (
    origin === new URL(request.url).origin &&
    request.headers.get("content-type")?.split(";")[0].trim() ===
      "application/json"
  );
}
