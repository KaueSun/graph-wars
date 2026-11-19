import {
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { databaseClient } from "@/db/client";
import { validateDisplayName, isSameOriginMutation } from "@/lib/profile";

const scrypt = promisify(scryptCallback),
  TTL = 30 * 86400_000;
export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export function emailAddress(value: unknown) {
  if (
    typeof value !== "string" ||
    value.length > 254 ||
    !/^\S+@\S+\.\S+$/.test(value)
  )
    throw new Error("Informe um e-mail válido.");
  return value.trim().toLowerCase();
}
export function passwordValue(value: unknown) {
  if (typeof value !== "string" || value.length < 10 || value.length > 128)
    throw new Error("Use uma senha entre 10 e 128 caracteres.");
  return value;
}
export async function passwordHash(value: string) {
  const salt = randomBytes(16).toString("hex");
  const key = (await scrypt(value, salt, 64)) as Buffer;
  return `scrypt:${salt}:${key.toString("hex")}`;
}
export async function verifyPassword(value: string, encoded: string) {
  const [scheme, salt, hex] = encoded.split(":");
  if (scheme !== "scrypt" || !salt || !hex || hex.length !== 128) return false;
  const expected = Buffer.from(hex, "hex"),
    actual = (await scrypt(value, salt, 64)) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
export async function localUser() {
  const token = (await cookies()).get("gw_account")?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const result = await databaseClient().execute({
    sql: "SELECT p.user_id,p.display_name,c.email FROM account_sessions s JOIN profiles p ON p.user_id=s.user_id JOIN credentials c ON c.user_id=p.user_id WHERE s.token_hash=? AND s.expires_at>?",
    args: [hashToken(token), Date.now()],
  });
  const r = result.rows[0];
  return r
    ? {
        userId: String(r.user_id),
        email: String(r.email),
        fullName: String(r.display_name),
        provider: "E-mail" as const,
      }
    : null;
}
export async function ensureProfile(user: {
  userId: string;
  fullName?: string | null;
}) {
  const db = databaseClient(),
    now = Date.now();
  await db.execute({
    sql: "INSERT INTO profiles(user_id,display_name,created_at,updated_at,public_id) VALUES(?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET public_id=COALESCE(profiles.public_id,excluded.public_id)",
    args: [
      user.userId,
      user.fullName?.slice(0, 24) || "Explorador",
      now,
      now,
      randomBytes(16).toString("hex"),
    ],
  });
}
export async function rateLimit(key: string, limit = 15) {
  const now = Date.now(),
    db = databaseClient();
  const r = await db.execute({
    sql: "INSERT INTO account_limits(key,hits,resets_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN resets_at<? THEN 1 ELSE hits+1 END,resets_at=CASE WHEN resets_at<? THEN excluded.resets_at ELSE resets_at END RETURNING hits",
    args: [hashToken(key), now + 900000, now, now],
  });
  if (Number(r.rows[0].hits) > limit)
    throw new Error("Muitas tentativas. Aguarde 15 minutos e tente novamente.");
  await db.execute({
    sql: "DELETE FROM account_limits WHERE resets_at<?",
    args: [now - 86400000],
  });
}
export async function jsonBody(request: Request, max = 65536) {
  if (!isSameOriginMutation(request))
    throw new Error("Solicitação de outra origem não permitida.");
  const text = await request.text();
  if (text.length > max) throw new Error("Solicitação muito grande.");
  return JSON.parse(text);
}
export const privateHeaders = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie",
};
export function apiError(error: unknown, status = 400) {
  const message =
    error instanceof Error ? error.message : "Não foi possível concluir.";
  return Response.json(
    {
      error: /SQL|table|column|UNIQUE|libsql|fetch|connect/i.test(message)
        ? "Serviço indisponível. Tente novamente."
        : message,
    },
    {
      status: message.includes("Muitas tentativas") ? 429 : status,
      headers: privateHeaders,
    },
  );
}
export async function accountAction(request: Request) {
  try {
    const b = await jsonBody(request, 4096),
      db = databaseClient(),
      secure = process.env.NODE_ENV === "production" ? "; Secure" : "",
      cookie = (token: string, age = TTL / 1000) =>
        `gw_account=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure}`;
    if (b.action === "logout") {
      const token = (await cookies()).get("gw_account")?.value;
      if (token)
        await db.execute({
          sql: "DELETE FROM account_sessions WHERE token_hash=?",
          args: [hashToken(token)],
        });
      return Response.json(
        { ok: true },
        { headers: { ...privateHeaders, "Set-Cookie": cookie("", 0) } },
      );
    }
    const email = emailAddress(b.email),
      password = passwordValue(b.password),
      ip = request.headers.get("x-real-ip") || "local";
    await rateLimit(`account:ip:${ip}`, 60);
    await rateLimit(`account:email:${email}`);
    const existing = (
      await db.execute({
        sql: "SELECT * FROM credentials WHERE email=?",
        args: [email],
      })
    ).rows[0];
    let userId: string, recoveryCode: string | undefined;
    if (b.action === "register") {
      if (existing)
        throw new Error(
          "Não foi possível cadastrar. Tente entrar ou recuperar o acesso.",
        );
      userId = `email:${randomUUID()}`;
      const name = validateDisplayName(b.name),
        encoded = await passwordHash(password);
      recoveryCode = randomBytes(16).toString("hex");
      const now = Date.now();
      await db.batch(
        [
          {
            sql: "INSERT INTO profiles(user_id,display_name,created_at,updated_at,public_id) VALUES(?,?,?,?,?)",
            args: [userId, name, now, now, randomBytes(16).toString("hex")],
          },
          {
            sql: "INSERT INTO credentials(user_id,email,password_hash,recovery_hash) VALUES(?,?,?,?)",
            args: [userId, email, encoded, hashToken(recoveryCode)],
          },
        ],
        "write",
      );
    } else if (b.action === "recover") {
      if (
        !existing ||
        typeof b.code !== "string" ||
        !timingSafeEqual(
          Buffer.from(hashToken(b.code.trim())),
          Buffer.from(String(existing.recovery_hash)),
        )
      )
        throw new Error("E-mail ou código de recuperação incorreto.");
      userId = String(existing.user_id);
      recoveryCode = randomBytes(16).toString("hex");
      const encoded = await passwordHash(password);
      const tx = await db.transaction("write");
      try {
        const updated = await tx.execute({
          sql: "UPDATE credentials SET password_hash=?,recovery_hash=? WHERE user_id=? AND recovery_hash=?",
          args: [
            encoded,
            hashToken(recoveryCode),
            userId,
            String(existing.recovery_hash),
          ],
        });
        if (!updated.rowsAffected) throw new Error("Este código já foi usado.");
        await tx.execute({
          sql: "DELETE FROM account_sessions WHERE user_id=?",
          args: [userId],
        });
        await tx.commit();
      } finally {
        tx.close();
      }
    } else if (b.action === "login") {
      // Perform the same expensive KDF even for unknown addresses.
      const dummy =
        "scrypt:0123456789abcdef0123456789abcdef:" + "00".repeat(64);
      if (
        !(await verifyPassword(
          password,
          String(existing?.password_hash ?? dummy),
        )) ||
        !existing
      )
        throw new Error("E-mail ou senha incorreto.");
      userId = String(existing.user_id);
    } else throw new Error("Ação inválida.");
    const token = randomBytes(32).toString("hex");
    await db.execute({
      sql: "INSERT INTO account_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
      args: [hashToken(token), userId, Date.now() + TTL],
    });
    await db.execute({
      sql: "DELETE FROM account_sessions WHERE expires_at<?",
      args: [Date.now()],
    });
    return Response.json(
      { ok: true, recoveryCode },
      { headers: { ...privateHeaders, "Set-Cookie": cookie(token) } },
    );
  } catch (e) {
    return apiError(e);
  }
}
