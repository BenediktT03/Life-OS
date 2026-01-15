import { useEffect, useState } from "react";
import { GlassCard } from "../../components/GlassCard";
import { dbExecute, dbSelect } from "../../lib/db";

type Row = { weight_kg: number | null };

export function WeightCard({ dateIso }: { dateIso: string }) {
  const [value, setValue] = useState<string>("");

  useEffect(() => {
    let alive = true;
    (async () => {
      const rows = await dbSelect<Row>("SELECT weight_kg FROM day_metrics WHERE date = ? LIMIT 1", [
        dateIso,
      ]);
      if (!alive) return;
      const w = rows?.[0]?.weight_kg;
      setValue(w == null ? "" : String(w));
    })();
    return () => {
      alive = false;
    };
  }, [dateIso]);

  async function save() {
    const n = value.trim() === "" ? null : Number(value.replace(",", "."));
    if (n !== null && (!Number.isFinite(n) || n <= 0)) return;

    await dbExecute(
      "UPDATE day_metrics SET weight_kg = ?, updated_at = (strftime('%Y-%m-%dT%H:%M:%fZ','now')) WHERE date = ?",
      [n, dateIso]
    );
  }

  return (
    <GlassCard title="Bodyweight" subtitle="Quick log (optional).">
      <div className="flex gap-2 items-center">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={() => void save()}
          placeholder="z.B. 73.6"
          className="flex-1 rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none placeholder:text-white/30"
        />
        <div className="text-sm text-white/70">kg</div>
        <button
          onClick={() => void save()}
          className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm hover:bg-white/15"
        >
          Save
        </button>
      </div>
      <div className="mt-2 text-xs text-white/55">
        Wird später automatisch als Woche/Monat/Jahr Chart angezeigt.
      </div>
    </GlassCard>
  );
}

