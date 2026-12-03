import fs from "node:fs/promises";
import path from "node:path";
import mysql from "mysql2/promise";
import { backendRoot } from "./config.mjs";

const selectState = "SELECT data FROM makanlah_state WHERE id = 1";

async function readState(connection, sql) {
  const [rows] = await connection.execute(sql);
  if (!rows.length) throw new Error("The MySQL database has no Makanlah state row.");
  return JSON.parse(rows[0].data);
}

export async function openMysqlStore(config, initialState) {
  const url = new URL(config.databaseUrl);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const ssl = config.mysqlSsl || config.mysqlCaFile ? {
    rejectUnauthorized: true,
    verifyIdentity: true,
    ...(config.mysqlCaFile && { ca: await fs.readFile(path.resolve(backendRoot, config.mysqlCaFile)) }),
  } : undefined;
  const pool = mysql.createPool({
    host,
    port: Number(url.port || 3306),
    socketPath: config.mysqlSocketPath || undefined,
    allowPublicKeyRetrieval: ["localhost", "127.0.0.1", "::1"].includes(host),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    charset: "utf8mb4_unicode_ci",
    jsonStrings: true,
    ssl,
    connectionLimit: config.databasePoolSize,
    connectTimeout: 5000,
    maxIdle: Math.max(0, config.databasePoolSize - 1),
    idleTimeout: 30000,
    queueLimit: 100,
  });

  try {
    if (initialState !== undefined) {
      await pool.query(`CREATE TABLE IF NOT EXISTS makanlah_state (
        id INT PRIMARY KEY CHECK (id = 1),
        data JSON NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await pool.execute(
        "INSERT INTO makanlah_state (id, data) VALUES (1, ?) ON DUPLICATE KEY UPDATE id = id",
        [JSON.stringify(initialState)],
      );
    }
  } catch (error) {
    await pool.end();
    throw error;
  }

  return {
    read: () => readState(pool, selectState),
    ping: async () => { await pool.query("SELECT 1"); },
    async transact(fn) {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        const state = await readState(connection, selectState + " FOR UPDATE");
        const result = await fn(state);
        await connection.execute("UPDATE makanlah_state SET data = ? WHERE id = 1", [JSON.stringify(state)]);
        await connection.commit();
        return structuredClone(result);
      } catch (error) {
        await connection.rollback().catch(() => connection.destroy());
        throw error;
      } finally {
        connection.release();
      }
    },
    close: () => pool.end(),
  };
}
