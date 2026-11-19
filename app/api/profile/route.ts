import { eq } from "drizzle-orm";
import { getAccountUser } from "@/lib/server/auth";
import { getDb } from "@/db";
import { profiles } from "@/db/schema";
import { isSameOriginMutation, validateDisplayName } from "@/lib/profile";
import { ensureProfile } from "@/lib/server/accounts";
import { getGuest } from "@/lib/server/session";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie" };

export async function GET(request: Request) {
  const user = await getAccountUser();
  if (user) await ensureProfile(user);
  if (!user) {
    try {
      return Response.json(
        { account: null, guest: await getGuest(request) },
        { headers },
      );
    } catch {
      return Response.json(
        { error: "Não foi possível carregar sua sessão." },
        { status: 503, headers },
      );
    }
  }
  try {
    const db = getDb();
    const now = Date.now();
    const defaultName = user.fullName?.trim().slice(0, 24) || "Explorador";
    await db
      .insert(profiles)
      .values({
        userId: user.userId,
        displayName: defaultName,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing({ target: profiles.userId });
    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.userId, user.userId))
      .limit(1);
    if (!profile) throw new Error("Profile unavailable");
    return Response.json(
      { account: { ...profile, email: user.email, provider: user.provider } },
      { headers },
    );
  } catch {
    return Response.json(
      { error: "Não foi possível carregar seu perfil. Tente novamente." },
      { status: 503, headers },
    );
  }
}

export async function PUT(request: Request) {
  const user = await getAccountUser();
  if (user) await ensureProfile(user);
  if (!user)
    return Response.json(
      { error: "Entre na sua conta para editar o perfil." },
      { status: 401, headers },
    );
  if (!isSameOriginMutation(request))
    return Response.json(
      { error: "Origem da solicitação inválida." },
      { status: 403, headers },
    );
  let displayName: string;
  try {
    const text = await request.text();
    if (text.length > 2048)
      throw new Error("Dados do perfil excedem o tamanho permitido.");
    displayName = validateDisplayName(JSON.parse(text).displayName);
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof SyntaxError
            ? "Dados de perfil inválidos."
            : error instanceof Error
              ? error.message
              : "Nome inválido.",
      },
      { status: 400, headers },
    );
  }
  try {
    const db = getDb();
    const now = Date.now();
    // Only the authenticated ID determines which account is written.
    const [profile] = await db
      .insert(profiles)
      .values({
        userId: user.userId,
        displayName,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: profiles.userId,
        set: { displayName, updatedAt: now },
      })
      .returning();
    return Response.json(
      { account: { ...profile, email: user.email, provider: user.provider } },
      { headers },
    );
  } catch {
    return Response.json(
      { error: "Não foi possível salvar o nome. Seu perfil não foi alterado." },
      { status: 503, headers },
    );
  }
}
