import { useEffect, useState } from "react";
import { dbExecute, dbSelect } from "../../lib/db";

type Profile = {
  id: string;
  name: string | null;
  birthdate: string | null;
  height_cm: number | null;
  default_weight_kg: number | null;
};

function ageFromBirthdate(b?: string | null): number | null {
  if (!b) return null;
  const [y, m, d] = b.split("-").map(Number);
  const bd = new Date(y, m - 1, d);
  const now = new Date();
  let age = now.getFullYear() - bd.getFullYear();
  const mDiff = now.getMonth() - bd.getMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < bd.getDate())) age--;
  return age;
}

export function ProfilePage() {
  const [p, setP] = useState<Profile | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      await dbExecute("INSERT OR IGNORE INTO profile (id) VALUES ('me')");
      const rows = await dbSelect<Profile>("SELECT * FROM profile WHERE id = 'me' LIMIT 1");
      if (!alive) return;
      setP(rows[0] ?? null);
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function save(next: Profile) {
    setP(next);
    await dbExecute(
      `
      UPDATE profile
      SET name = ?, birthdate = ?, height_cm = ?, default_weight_kg = ?, updated_at = ?
      WHERE id = 'me'
      `,
      [
        next.name ?? null,
        next.birthdate ?? null,
        next.height_cm ?? null,
        next.default_weight_kg ?? null,
        new Date().toISOString(),
      ]
    );
  }

  if (!p) {
    return (
      <div className="h-full rounded-3xl border border-white/10 bg-black/20 p-4">
        Loading…
      </div>
    );
  }

  const age = ageFromBirthdate(p.birthdate);

  return (
    <div className="h-full overflow-hidden grid grid-cols-[1fr_1fr] gap-4">
      <div className="h-full overflow-hidden rounded-3xl border border-white/10 bg-black/20 backdrop-blur-2xl">
        <div className="border-b border-white/10 px-5 py-4">
          <div className="text-sm font-semibold">Personal</div>
          <div className="text-[11px] text-white/55">Basisdaten für Targets und BW-Workouts.</div>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <div className="text-xs text-white/55 mb-1">Name</div>
            <input
              value={p.name ?? ""}
              onChange={(e) => void save({ ...p, name: e.target.value })}
              className="w-full rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none"
              placeholder="Benedikt…"
            />
          </div>

          <div>
            <div className="text-xs text-white/55 mb-1">Birthdate</div>
            <input
              value={p.birthdate ?? ""}
              onChange={(e) => void save({ ...p, birthdate: e.target.value })}
              className="w-full rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none"
              placeholder="YYYY-MM-DD"
            />
            <div className="mt-1 text-[11px] text-white/45">
              {age == null ? "Age: —" : `Age: ${age}`}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-xs text-white/55 mb-1">Height (cm)</div>
              <input
                value={p.height_cm ?? ""}
                onChange={(e) =>
                  void save({ ...p, height_cm: e.target.value === "" ? null : Number(e.target.value) })
                }
                className="w-full rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none"
                placeholder="178"
              />
            </div>
            <div>
              <div className="text-xs text-white/55 mb-1">Default weight (kg)</div>
              <input
                value={p.default_weight_kg ?? ""}
                onChange={(e) =>
                  void save({
                    ...p,
                    default_weight_kg: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                className="w-full rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none"
                placeholder="73.6"
              />
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
            <div className="text-xs text-white/55">Next</div>
            <div className="mt-1 text-[11px] text-white/45">
              Targets (kcal/protein) + Fitness/Formeln kommen in Phase 3+.
            </div>
          </div>
        </div>
      </div>

      <div className="h-full overflow-hidden rounded-3xl border border-white/10 bg-black/20 backdrop-blur-2xl">
        <div className="border-b border-white/10 px-5 py-4">
          <div className="text-sm font-semibold">Goals (placeholder)</div>
          <div className="text-[11px] text-white/55">Kommt nach Workout/Food V2.</div>
        </div>
        <div className="p-5 text-sm text-white/55">
          Hier bauen wir später: Zielgewicht, Bulk/Cut/Maintain, Proteinbedarf, kcal Targets, Aktivitätslevel.
        </div>
      </div>
    </div>
  );
}

