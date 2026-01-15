import { dbExecute, dbSelect } from "./db";

function slug(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "_");
}

export async function ensureSeeded() {
  // Best-effort cleanup (safe even if empty)
  await dbExecute(
    "DELETE FROM habits WHERE rowid NOT IN (SELECT MIN(rowid) FROM habits GROUP BY name)"
  );
  await dbExecute(
    "DELETE FROM finance_categories WHERE rowid NOT IN (SELECT MIN(rowid) FROM finance_categories GROUP BY name, kind)"
  );

  // Ensure profile exists
  await dbExecute("INSERT OR IGNORE INTO profile (id) VALUES ('me')");

  const rows = await dbSelect<{ value: string }>(
    "SELECT value FROM settings WHERE key = ?",
    ["seed_v1"]
  );
  if (rows.length > 0 && rows[0].value === "1") return;

  const habits = [
    { name: "Disziplin", icon: "🔥" },
    { name: "Bewegung", icon: "🏃" },
    { name: "Klarheit", icon: "🧠" },
  ];

  for (const h of habits) {
    const id = `habit_${slug(h.name)}`;
    await dbExecute(
      `
      INSERT INTO habits (id, name, icon, is_active)
      VALUES (?, ?, ?, 1)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        icon = excluded.icon,
        is_active = 1
      `,
      [id, h.name, h.icon]
    );
  }

  const cats = [
    { name: "Food", kind: "expense", color: "#94a3b8" },
    { name: "Transport", kind: "expense", color: "#94a3b8" },
    { name: "Health", kind: "expense", color: "#94a3b8" },
    { name: "Fun", kind: "expense", color: "#94a3b8" },
    { name: "Income", kind: "income", color: "#94a3b8" },
  ] as const;

  for (const c of cats) {
    const id = `cat_${slug(c.kind)}_${slug(c.name)}`;
    await dbExecute(
      `
      INSERT INTO finance_categories (id, name, kind, color)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        kind = excluded.kind,
        color = excluded.color
      `,
      [id, c.name, c.kind, c.color]
    );
  }

  await dbExecute("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", [
    "seed_v1",
    "1",
  ]);
}
