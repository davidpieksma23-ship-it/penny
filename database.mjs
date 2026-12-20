import pg from "pg";
import { DatabaseSync } from "node:sqlite";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export async function migrate(url) {
  if (!url || new URL(url).hostname.includes("-pooler."))
    throw Error(
      "Set DATABASE_URL_UNPOOLED to a direct PostgreSQL connection for migration.",
    );
  const client = new pg.Client({
    connectionString: url,
    connectionTimeoutMillis: 10000,
  });
  try {
    await client.connect();
    await client.query(
      await readFile(new URL("./postgres.sql", import.meta.url), "utf8"),
    );
  } finally {
    await client.end();
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  try {
    await migrate(
      process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL,
    );
    console.log("Penny schema ready");
  } catch (e) {
    console.error(
      "Migration failed. Check the direct connection and schema privileges.",
      e.code || "",
    );
    process.exitCode = 1;
  }
}

// SQL comes exclusively from server statements. Values are bound separately.
function postgresQuery(sql) {
  let n = 0;
  return sql
    .replace(
      /\b(FROM|INTO|UPDATE|REFERENCES|CREATE TABLE IF NOT EXISTS) (wa_links|wa_receipts|users|codes|sessions|members|homes|shared|clerk_users)\b/gi,
      "$1 penny.$2",
    )
    .replace(
      "json_each(shared.people)",
      "jsonb_array_elements_text(shared.people::jsonb) AS split(value)",
    )
    .replace(/\?/g, () => "$" + ++n);
}
export function database(file) {
  if (!/^postgres(ql)?:\/\//.test(file)) {
    const db = new DatabaseSync(file);
    db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS homes(owner TEXT PRIMARY KEY,cap INTEGER,currency TEXT);
    CREATE TABLE IF NOT EXISTS members(owner TEXT,email TEXT,PRIMARY KEY(owner,email));
    CREATE TABLE IF NOT EXISTS shared(id TEXT PRIMARY KEY,owner TEXT,payer TEXT,label TEXT,amount INTEGER,day TEXT);
    CREATE TABLE IF NOT EXISTS clerk_users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL);
    CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,salt TEXT,verifier BLOB,revision INTEGER DEFAULT 0,budget TEXT,updated INTEGER);
    CREATE TABLE IF NOT EXISTS codes(email TEXT PRIMARY KEY,mode TEXT,digest TEXT,expires INTEGER,salt TEXT,verifier BLOB);
    CREATE TABLE IF NOT EXISTS sessions(digest TEXT PRIMARY KEY,email TEXT,expires INTEGER);`);
    if (
      !db
        .prepare("PRAGMA table_info(shared)")
        .all()
        .some((c) => c.name === "people")
    )
      db.exec("ALTER TABLE shared ADD COLUMN people TEXT");

    return {
      get: (sql, ...args) => db.prepare(sql).get(...args),
      all: (sql, ...args) => db.prepare(sql).all(...args),
      run: (sql, ...args) => db.prepare(sql).run(...args),
      async batch(queries, beforeCommit, requireChanges = false) {
        // Never yield during a transaction on the shared SQLite connection.
        if (beforeCommit) await beforeCommit();
        db.exec("BEGIN");
        try {
          for (const [sql, ...args] of queries) {
            const result = db.prepare(sql).run(...args);
            if (requireChanges && !result.changes)
              throw Error("Concurrent write");
          }
          db.exec("COMMIT");
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
      },
      check: () => db.prepare("SELECT 1").get(),
      close: () => db.close(),
    };
  }
  const pool = new pg.Pool({
    connectionString: file,
    max: 5,
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
  });
  pool.on("error", () => console.error("Idle database connection closed"));
  const query = (sql, args) => pool.query(postgresQuery(sql), args);
  const row = (r) => {
    if (r)
      for (const k of ["cap", "amount", "updated", "expires"])
        if (r[k] != null) r[k] = Number(r[k]);
    return r;
  };
  return {
    get: async (sql, ...args) => row((await query(sql, args)).rows[0]),
    all: async (sql, ...args) => (await query(sql, args)).rows.map(row),
    run: async (sql, ...args) => ({
      changes: (await query(sql, args)).rowCount,
    }),
    async batch(queries, beforeCommit, requireChanges = false) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        for (const [sql, ...args] of queries) {
          const result = await client.query(postgresQuery(sql), args);
          if (requireChanges && !result.rowCount)
            throw Error("Concurrent write");
        }
        // A rejected identity deletion must leave the account recoverable.
        if (beforeCommit) await beforeCommit();
        await client.query("COMMIT");
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally {
        client.release();
      }
    },
    check: () => pool.query("SELECT revision FROM penny.users LIMIT 0"),
    close: () => pool.end(),
  };
}
