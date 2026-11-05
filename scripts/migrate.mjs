import { createClient } from "@libsql/client";
import { readdir, readFile } from "node:fs/promises";
if (!process.env.TURSO_DATABASE_URL) throw new Error("Defina TURSO_DATABASE_URL e TURSO_AUTH_TOKEN antes de migrar.");
const db=createClient({url:process.env.TURSO_DATABASE_URL,authToken:process.env.TURSO_AUTH_TOKEN});
await db.execute("CREATE TABLE IF NOT EXISTS gw_migrations (name TEXT PRIMARY KEY)");
for (const name of (await readdir(new URL('../drizzle/',import.meta.url))).filter(n=>n.endsWith('.sql')).sort()) {
 const done=await db.execute({sql:'SELECT name FROM gw_migrations WHERE name=?',args:[name]});
 if(done.rows.length) continue;
 const sql=await readFile(new URL('../drizzle/'+name,import.meta.url),'utf8');
 const statements=sql.split(';').map(s=>s.replace(/--[^\n]*/g,'').trim()).filter(Boolean);
 await db.batch([...statements,{sql:'INSERT INTO gw_migrations(name) VALUES (?)',args:[name]}],'write');
 console.log('Aplicada:',name);
}
db.close();
