import { databaseClient } from "@/db/client";
import { getAccountUser } from "./auth";
import {
  apiError,
  ensureProfile,
  jsonBody,
  privateHeaders,
  rateLimit,
} from "./accounts";
import { BADGES, streak, studyDay, dayBefore } from "@/lib/career";
export async function communityGET(request: Request) {
  try {
    const db = databaseClient(),
      url = new URL(request.url),
      user = await getAccountUser();
    if (url.searchParams.has("ranking")) {
      let start = studyDay();
      const dow = new Date(`${start}T12:00:00Z`).getUTCDay();
      for (let i = 0; i < (dow + 6) % 7; i++) start = dayBefore(start);
      const rows = await db.execute({
        sql: "SELECT p.public_id AS publicId,p.display_name AS displayName,SUM(c.xp) AS xp,COUNT(*) AS stages FROM career_progress c JOIN profiles p ON p.user_id=c.user_id WHERE c.completed_at>=? GROUP BY c.user_id ORDER BY xp DESC,stages DESC,MIN(c.completed_at) ASC LIMIT 20",
        args: [Date.parse(`${start}T00:00:00-03:00`)],
      });
      return Response.json(
        { start, players: rows.rows },
        { headers: privateHeaders },
      );
    }
    const id = url.searchParams.get("profile");
    if (id) {
      if (!/^[a-f0-9]{32}$/.test(id))
        return apiError(new Error("Perfil não encontrado."), 404);
      const row = (
        await db.execute({
          sql: "SELECT user_id,display_name,public_id,created_at FROM profiles WHERE public_id=?",
          args: [id],
        })
      ).rows[0];
      if (!row) return apiError(new Error("Perfil não encontrado."), 404);
      const owner = String(row.user_id);
      const results = await db.batch(
        [
          {
            sql: "SELECT COALESCE(SUM(xp),0) AS xp,COUNT(*) AS stages FROM career_progress WHERE user_id=?",
            args: [owner],
          },
          {
            sql: "SELECT a.badge_id,a.earned_at FROM profile_badges p JOIN achievements a ON p.user_id=a.user_id AND p.badge_id=a.badge_id WHERE p.user_id=? ORDER BY p.slot",
            args: [owner],
          },
          { sql: "SELECT day FROM study_days WHERE user_id=?", args: [owner] },
        ],
        "read",
      );
      const friendship =
        user && user.userId !== owner
          ? (
              await db.execute({
                sql: "SELECT state,requester FROM friendships WHERE low_id=? AND high_id=?",
                args: [
                  [user.userId, owner].sort()[0],
                  [user.userId, owner].sort()[1],
                ],
              })
            ).rows[0]
          : null;
      return Response.json(
        {
          profile: {
            publicId: id,
            displayName: row.display_name,
            createdAt: row.created_at,
            ...results[0].rows[0],
            badges: results[1].rows,
            streak: streak(results[2].rows.map((r) => String(r.day))).current,
          },
          self: user?.userId === owner,
          canRequest: !!user && user.userId !== owner,
          relationship: friendship
            ? {
                state: friendship.state,
                incoming: friendship.requester !== user?.userId,
              }
            : null,
        },
        { headers: privateHeaders },
      );
    }
    if (!user)
      return Response.json({ account: false }, { headers: privateHeaders });
    await ensureProfile(user);
    const mine = (
      await db.execute({
        sql: "SELECT public_id FROM profiles WHERE user_id=?",
        args: [user.userId],
      })
    ).rows[0];
    const results = await db.batch(
      [
        {
          sql: "SELECT badge_id,earned_at FROM achievements WHERE user_id=?",
          args: [user.userId],
        },
        {
          sql: "SELECT badge_id,slot FROM profile_badges WHERE user_id=? ORDER BY slot",
          args: [user.userId],
        },
        {
          sql: "SELECT p.public_id AS publicId,p.display_name AS displayName,f.state,(f.requester<>?) AS incoming FROM friendships f JOIN profiles p ON p.user_id=CASE WHEN f.low_id=? THEN f.high_id ELSE f.low_id END WHERE f.low_id=? OR f.high_id=? ORDER BY f.created_at DESC LIMIT 100",
          args: [user.userId, user.userId, user.userId, user.userId],
        },
      ],
      "read",
    );
    return Response.json(
      {
        account: true,
        publicId: mine.public_id,
        badges: results[0].rows,
        showcase: results[1].rows,
        friends: results[2].rows,
      },
      { headers: privateHeaders },
    );
  } catch (e) {
    return apiError(e, 503);
  }
}
export async function communityPOST(request: Request) {
  try {
    const b = await jsonBody(request, 4096),
      user = await getAccountUser();
    if (!user)
      return apiError(
        new Error("Entre na sua conta para usar amizades e conquistas."),
        401,
      );
    await ensureProfile(user);
    await rateLimit(`community:${user.userId}`, 60);
    const db = databaseClient();
    if (b.action === "showcase") {
      if (
        !Array.isArray(b.badges) ||
        b.badges.length > 3 ||
        new Set(b.badges).size !== b.badges.length ||
        b.badges.some((id: unknown) => !BADGES.some((v) => v.id === id))
      )
        throw new Error("Escolha até três conquistas diferentes.");
      const tx = await db.transaction("write");
      try {
        const mine = (
          await tx.execute({
            sql: "SELECT badge_id FROM achievements WHERE user_id=?",
            args: [user.userId],
          })
        ).rows.map((r) => r.badge_id);
        if (b.badges.some((id: string) => !mine.includes(id)))
          throw new Error("Você só pode exibir conquistas que ganhou.");
        await tx.execute({
          sql: "DELETE FROM profile_badges WHERE user_id=?",
          args: [user.userId],
        });
        for (const [slot, badge] of b.badges.entries())
          await tx.execute({
            sql: "INSERT INTO profile_badges(user_id,badge_id,slot) VALUES(?,?,?)",
            args: [user.userId, badge, slot],
          });
        await tx.commit();
      } finally {
        tx.close();
      }
      return Response.json({ ok: true }, { headers: privateHeaders });
    }
    if (typeof b.publicId !== "string" || !/^[a-f0-9]{32}$/.test(b.publicId))
      throw new Error("Link de perfil inválido.");
    const target = (
      await db.execute({
        sql: "SELECT user_id FROM profiles WHERE public_id=?",
        args: [b.publicId],
      })
    ).rows[0];
    if (!target) throw new Error("Perfil não encontrado.");
    const other = String(target.user_id);
    if (other === user.userId) throw new Error("Este é seu próprio perfil.");
    const [low, high] = [user.userId, other].sort();
    if (b.action === "request") {
      const count = (
        await db.execute({
          sql: "SELECT COUNT(*) AS n FROM friendships WHERE low_id=? OR high_id=?",
          args: [user.userId, user.userId],
        })
      ).rows[0];
      if (Number(count.n) >= 100)
        throw new Error("Limite de 100 conexões atingido.");
      await db.execute({
        sql: "INSERT INTO friendships(low_id,high_id,requester,state,created_at) VALUES(?,?,?,?,?) ON CONFLICT(low_id,high_id) DO NOTHING",
        args: [low, high, user.userId, "pending", Date.now()],
      });
    } else if (b.action === "accept") {
      const result = await db.execute({
        sql: "UPDATE friendships SET state=? WHERE low_id=? AND high_id=? AND state=? AND requester<>?",
        args: ["accepted", low, high, "pending", user.userId],
      });
      if (!result.rowsAffected)
        throw new Error("Somente quem recebeu o pedido pode aceitá-lo.");
    } else if (["decline", "cancel", "remove"].includes(b.action)) {
      // Only the two participants can reach this pair; acceptance is never implicit.
      await db.execute({
        sql: "DELETE FROM friendships WHERE low_id=? AND high_id=?",
        args: [low, high],
      });
    } else throw new Error("Ação inválida.");
    return Response.json({ ok: true }, { headers: privateHeaders });
  } catch (e) {
    return apiError(e);
  }
}
