import { randomUUID } from "node:crypto";
import { databaseClient } from "@/db/client";
import { getAccountUser } from "./auth";
import {
  apiError,
  ensureProfile,
  jsonBody,
  privateHeaders,
  rateLimit,
} from "./accounts";
import {
  STAGES,
  earnedBadges,
  streak,
  studyDay,
  unlocked,
  type Progress,
} from "@/lib/career";
import { studyMission } from "@/lib/study/generator";
import { verifyProof } from "@/lib/study/proof";
import { cardFor } from "@/lib/study/catalog";
export async function careerState(userId: string) {
  const db = databaseClient();
  const results = await db.batch(
    [
      {
        sql: "SELECT stage_id,stars,xp,completed_at FROM career_progress WHERE user_id=?",
        args: [userId],
      },
      {
        sql: "SELECT day FROM study_days WHERE user_id=? ORDER BY day",
        args: [userId],
      },
      {
        sql: "SELECT badge_id,earned_at FROM achievements WHERE user_id=?",
        args: [userId],
      },
    ],
    "read",
  );
  const progress = results[0].rows as unknown as Progress[],
    xp = progress.reduce((s, p) => s + Number(p.xp), 0),
    days = results[1].rows.map((r) => String(r.day));
  return {
    account: true,
    progress,
    xp,
    level: Math.floor(xp / 1000) + 1,
    streak: streak(days),
    badges: results[2].rows,
  };
}
export async function careerGET() {
  try {
    const user = await getAccountUser();
    if (!user)
      return Response.json({ account: false }, { headers: privateHeaders });
    await ensureProfile(user);
    return Response.json(await careerState(user.userId), {
      headers: privateHeaders,
    });
  } catch (e) {
    return apiError(e, 503);
  }
}
export async function careerPOST(request: Request) {
  try {
    const b = await jsonBody(request),
      user = await getAccountUser();
    if (!user)
      return apiError(
        new Error("Entre na conta para salvar sua carreira."),
        401,
      );
    await ensureProfile(user);
    const db = databaseClient(),
      now = Date.now();
    await rateLimit(`career:${user.userId}`, 240);
    if (b.action === "start") {
      const stage = STAGES.find((s) => s.id === b.stageId);
      if (!stage) throw new Error("Fase inválida.");
      const state = await careerState(user.userId);
      if (!unlocked(stage.id, state.progress))
        return apiError(
          new Error("Conclua a fase anterior para desbloquear esta."),
          403,
        );
      const id = randomUUID(),
        seed = randomUUID();
      await db.batch(
        [
          {
            sql: "DELETE FROM career_attempts WHERE user_id=? AND status=? AND expires_at<?",
            args: [user.userId, "playing", now],
          },
          {
            sql: "INSERT INTO career_attempts(id,user_id,stage_id,seed,created_at,expires_at) VALUES(?,?,?,?,?,?)",
            args: [id, user.userId, stage.id, seed, now, now + 86400000],
          },
        ],
        "write",
      );
      return Response.json(
        {
          attemptId: id,
          mission: studyMission(stage.missionId, seed, stage.difficulty),
        },
        { headers: privateHeaders },
      );
    }
    const row = (
      await db.execute({
        sql: "SELECT * FROM career_attempts WHERE id=? AND user_id=?",
        args: [String(b.attemptId ?? ""), user.userId],
      })
    ).rows[0];
    if (!row) throw new Error("Tentativa não encontrada.");
    if (row.status === "completed")
      return Response.json(
        { completed: true, state: await careerState(user.userId) },
        { headers: privateHeaders },
      );
    if (Number(row.expires_at) < now)
      throw new Error("Esta tentativa expirou. Inicie outra variação.");
    const stage = STAGES.find((s) => s.id === row.stage_id)!,
      mission = studyMission(
        stage.missionId,
        String(row.seed),
        stage.difficulty,
      );
    if (b.action === "hint") {
      await db.execute({
        sql: "UPDATE career_attempts SET hints=1 WHERE id=?",
        args: [String(row.id)],
      });
      return Response.json(
        { hint: cardFor(stage.missionId).hint },
        { headers: privateHeaders },
      );
    }
    if (b.action === "mistake") {
      await db.execute({
        sql: "UPDATE career_attempts SET mistakes=MIN(1000,mistakes+1) WHERE id=? AND status=?",
        args: [String(row.id), "playing"],
      });
      return Response.json({ ok: true }, { headers: privateHeaders });
    }
    if (b.action !== "submit") throw new Error("Ação inválida.");
    let valid = false;
    try {
      valid = verifyProof(mission, b.proof ?? {});
    } catch {
      valid = false;
    }
    if (!valid) {
      await db.execute({
        sql: "UPDATE career_attempts SET mistakes=MIN(1000,mistakes+1) WHERE id=?",
        args: [String(row.id)],
      });
      return apiError(
        new Error(
          "A solução ainda não atende às condições da fase. Revise sua construção.",
        ),
      );
    }
    const tx = await db.transaction("write");
    try {
      // Re-read inside the write transaction: duplicate submits and late hints cannot farm XP.
      const fresh = (
        await tx.execute({
          sql: "SELECT * FROM career_attempts WHERE id=? AND status=?",
          args: [String(row.id), "playing"],
        })
      ).rows[0];
      if (fresh) {
        const mistakes = Math.max(
            Number(fresh.mistakes),
            Math.min(
              1000,
              Number.isInteger(b.mistakes) && b.mistakes >= 0
                ? b.mistakes
                : 1000,
            ),
          ),
          hints = Number(fresh.hints) > 0 || b.hints > 0,
          stars = !mistakes && !hints ? 3 : !mistakes ? 2 : 1,
          xp = stars * 100;
        await tx.execute({
          sql: "INSERT INTO career_progress(user_id,stage_id,stars,xp,completed_at) VALUES(?,?,?,?,?) ON CONFLICT(user_id,stage_id) DO UPDATE SET stars=MAX(stars,excluded.stars),xp=MAX(xp,excluded.xp)",
          args: [user.userId, stage.id, stars, xp, now],
        });
        await tx.execute({
          sql: "INSERT OR IGNORE INTO study_days(user_id,day) VALUES(?,?)",
          args: [user.userId, studyDay(new Date(now))],
        });
        await tx.execute({
          sql: "UPDATE career_attempts SET status=?,completed_at=? WHERE id=?",
          args: ["completed", now, String(row.id)],
        });
        const progress = (
            await tx.execute({
              sql: "SELECT * FROM career_progress WHERE user_id=?",
              args: [user.userId],
            })
          ).rows as unknown as Progress[],
          days = (
            await tx.execute({
              sql: "SELECT day FROM study_days WHERE user_id=?",
              args: [user.userId],
            })
          ).rows.map((r) => String(r.day));
        for (const badge of earnedBadges(progress, days))
          await tx.execute({
            sql: "INSERT OR IGNORE INTO achievements(user_id,badge_id,earned_at) VALUES(?,?,?)",
            args: [user.userId, badge, now],
          });
      }
      await tx.commit();
    } finally {
      tx.close();
    }
    return Response.json(
      { completed: true, state: await careerState(user.userId) },
      { headers: privateHeaders },
    );
  } catch (e) {
    return apiError(e);
  }
}
