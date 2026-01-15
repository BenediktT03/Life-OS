import Database from "@tauri-apps/plugin-sql";

export type DbExecResult = {
  rowsAffected: number;
  lastInsertId?: number;
};

let dbPromise: Promise<Database> | null = null;

export function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = Database.load("sqlite:lifestack.db");
  }
  return dbPromise;
}

export async function dbSelect<T>(
  sql: string,
  bindValues: unknown[] = []
): Promise<T[]> {
  const db = await getDb();
  return db.select<T>(sql, bindValues);
}

export async function dbExecute(
  sql: string,
  bindValues: unknown[] = []
): Promise<DbExecResult> {
  const db = await getDb();
  return db.execute(sql, bindValues) as unknown as DbExecResult;
}

export async function dbHealthcheck(): Promise<{ ok: boolean; metaKeys: number }> {
  try {
    const rows = await dbSelect<{ n: number }>(
      "SELECT COUNT(*) as n FROM app_meta"
    );
    return { ok: true, metaKeys: rows?.[0]?.n ?? 0 };
  } catch {
    return { ok: false, metaKeys: 0 };
  }
}

