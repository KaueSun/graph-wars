import { env } from "cloudflare:workers";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import type { GuestProfile } from "@/lib/profile";

export function database() {
  if (!env.DB) throw new Error("Database unavailable");
  return env.DB;
}
export async function tokenHash(token: string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token),
  );
  return [...new Uint8Array(hash)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
export async function getGuest(request: Request): Promise<GuestProfile | null> {
  const token = request.headers
    .get("cookie")
    ?.split(";")
    .map((x) => x.trim())
    .find((x) => x.startsWith("gw_guest="))
    ?.slice("gw_guest=".length);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const hash = await tokenHash(token);
  return database()
    .prepare(
      "SELECT id, display_name AS displayName, expires_at AS expiresAt FROM guests WHERE token_hash = ? AND expires_at > ?",
    )
    .bind(hash, Date.now())
    .first<GuestProfile>();
}
export async function getPlayer(request: Request) {
  const user = await getChatGPTUser();
  if (user) {
    const row = await database()
      .prepare("SELECT display_name FROM profiles WHERE user_id = ?")
      .bind(user.userId)
      .first<{ display_name: string }>();
    return {
      id: `user:${user.userId}`,
      displayName:
        row?.display_name || user.fullName?.slice(0, 24) || "Explorador",
    };
  }
  const guest = await getGuest(request);
  return guest
    ? { id: `guest:${guest.id}`, displayName: guest.displayName }
    : null;
}
