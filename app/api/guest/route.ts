import { isSameOriginMutation, validateDisplayName } from "@/lib/profile";
import { database, getGuest, tokenHash } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  const headers: Record<string, string> = {
    "Cache-Control": "private, no-store",
  };
  if (!isSameOriginMutation(request))
    return Response.json(
      { error: "Origem inválida." },
      { status: 403, headers },
    );
  try {
    const raw = await request.text();
    if (raw.length > 2048)
      return Response.json(
        { error: "Dados muito grandes." },
        { status: 413, headers },
      );
    const data = JSON.parse(raw);
    const existing = await getGuest(request);
    const displayName =
      data.displayName === undefined
        ? existing?.displayName || "Convidado"
        : validateDisplayName(data.displayName);
    if (existing) {
      await database()
        .prepare("UPDATE guests SET display_name = ? WHERE id = ?")
        .bind(displayName, existing.id)
        .run();
      return Response.json(
        { guest: { ...existing, displayName } },
        { headers },
      );
    }
    const token = [...crypto.getRandomValues(new Uint8Array(32))]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join("");
    const guest = {
      id: crypto.randomUUID(),
      displayName,
      expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
    };
    await database()
      .prepare(
        "INSERT INTO guests (id, token_hash, display_name, expires_at) VALUES (?, ?, ?, ?)",
      )
      .bind(guest.id, await tokenHash(token), displayName, guest.expiresAt)
      .run();
    headers["Set-Cookie"] =
      `gw_guest=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${new URL(request.url).protocol === "https:" ? "; Secure" : ""}`;
    return Response.json({ guest }, { headers });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof SyntaxError
            ? "Dados inválidos."
            : error instanceof Error && /nome|caracteres/.test(error.message)
              ? error.message
              : "Não foi possível iniciar a sessão de convidado.",
      },
      { status: 400, headers },
    );
  }
}
