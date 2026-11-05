import { createClient, type Client, type InValue } from "@libsql/client";
let client: Client | undefined;
export function databaseClient() {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL;
    if (!url)
      throw new Error(
        "Configure TURSO_DATABASE_URL para habilitar perfis e multiplayer.",
      );
    if (
      process.env.VERCEL &&
      !url.startsWith("libsql://") &&
      !url.startsWith("https://")
    )
      throw new Error("Use um banco remoto compartilhado na Vercel.");
    client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  }
  return client;
}
// A small SQL facade preserves the conditional, atomic writes used by duels.
export function database() {
  return {
    prepare(sql: string) {
      const statement = (args: InValue[] = []) => ({
        bind(...values: InValue[]) {
          return statement(values);
        },
        async first<T>() {
          const result = await databaseClient().execute({ sql, args });
          return (result.rows[0] as unknown as T) ?? null;
        },
        async all<T>() {
          const result = await databaseClient().execute({ sql, args });
          return { results: result.rows as unknown as T[] };
        },
        async run() {
          const result = await databaseClient().execute({ sql, args });
          return { meta: { changes: result.rowsAffected } };
        },
      });
      return statement();
    },
  };
}
