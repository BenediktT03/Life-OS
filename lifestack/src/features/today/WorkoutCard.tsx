import { useEffect, useMemo, useState } from "react";
import { GlassCard } from "../../components/GlassCard";
import { dbExecute, dbSelect } from "../../lib/db";

type Session = { id: string; date: string; session_type: string | null; note: string | null };
type Exercise = { id: string; name: string; order_index: number };
type SetRow = {
  id: string;
  exercise_id: string;
  set_index: number;
  reps: number | null;
  weight_kg: number | null;
  seconds: number | null;
  note: string | null;
};

function uuid(): string {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const c: any = (globalThis as any).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

const QUICK_TEMPLATES = ["Pull", "Push", "Legs", "Core", "Run", "Walk"] as const;

const TEMPLATE_DEFAULTS: Record<string, string[]> = {
  Pull: ["Pull-ups", "Chin-ups"],
  Push: ["Dips", "Push-ups"],
  Legs: ["Squats", "Lunges"],
  Core: ["Plank", "Leg Raises"],
  Run: ["Run"],
  Walk: ["Walk"],
};

const QUICK_EXERCISES = [
  "Pull-ups",
  "Chin-ups",
  "Dips",
  "Push-ups",
  "Squats",
  "Lunges",
  "Plank",
  "Leg Raises",
  "Run",
  "Walk",
];

export function WorkoutCard({
  dateIso,
  className,
}: {
  dateIso: string;
  className?: string;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [setsByExercise, setSetsByExercise] = useState<Record<string, SetRow[]>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [customName, setCustomName] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const selectedNames = useMemo(() => new Set(exercises.map((e) => e.name)), [exercises]);

  async function getOrCreateSession(): Promise<Session> {
    const existing = await dbSelect<Session>(
      "SELECT id, date, session_type, note FROM workout_sessions WHERE date = ? LIMIT 1",
      [dateIso]
    );
    if (existing.length > 0) return existing[0];

    const id = uuid();
    await dbExecute(
      "INSERT INTO workout_sessions (id, date, session_type, duration_min, rpe, note) VALUES (?, ?, NULL, NULL, NULL, NULL)",
      [id, dateIso]
    );

    return { id, date: dateIso, session_type: null, note: null };
  }

  async function loadAll(s: Session) {
    const ex = await dbSelect<Exercise>(
      "SELECT id, name, order_index FROM workout_exercises WHERE session_id = ? ORDER BY order_index ASC",
      [s.id]
    );
    setExercises(ex);

    const map: Record<string, SetRow[]> = {};
    for (const e of ex) {
      const sets = await dbSelect<SetRow>(
        "SELECT id, exercise_id, set_index, reps, weight_kg, seconds, note FROM workout_sets WHERE exercise_id = ? ORDER BY set_index ASC",
        [e.id]
      );
      map[e.id] = sets;
    }
    setSetsByExercise(map);
  }

  useEffect(() => {
    let alive = true;
    (async () => {
      const s = await getOrCreateSession();
      if (!alive) return;
      setSession(s);
      await loadAll(s);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateIso]);

  function flash(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 1200);
  }

  async function addExercise(name: string) {
    if (!session) return;
    const trimmed = name.trim();
    if (!trimmed) return;
    if (selectedNames.has(trimmed)) return;

    const nextOrder = exercises.length;
    const id = uuid();
    await dbExecute(
      "INSERT INTO workout_exercises (id, session_id, name, order_index) VALUES (?, ?, ?, ?)",
      [id, session.id, trimmed, nextOrder]
    );

    const ex: Exercise = { id, name: trimmed, order_index: nextOrder };
    setExercises((prev) => [...prev, ex]);
    setSetsByExercise((prev) => ({ ...prev, [id]: [] }));
  }

  async function applyTemplate(t: string) {
    if (!session) return;

    // set template
    setSession({ ...session, session_type: t });
    await dbExecute("UPDATE workout_sessions SET session_type = ? WHERE id = ?", [t, session.id]);

    // add defaults
    const defaults = TEMPLATE_DEFAULTS[t] ?? [];
    for (const ex of defaults) {
      if (!selectedNames.has(ex)) {
        // eslint-disable-next-line no-await-in-loop
        await addExercise(ex);
      }
    }

    flash(`Template: ${t}`);
  }

  async function removeExercise(exerciseId: string) {
    await dbExecute("DELETE FROM workout_exercises WHERE id = ?", [exerciseId]);
    setExercises((prev) => prev.filter((e) => e.id !== exerciseId));
    setSetsByExercise((prev) => {
      const copy = { ...prev };
      delete copy[exerciseId];
      return copy;
    });
    setExpanded((prev) => {
      const copy = { ...prev };
      delete copy[exerciseId];
      return copy;
    });
  }

  async function addSet(exerciseId: string) {
    const current = setsByExercise[exerciseId] ?? [];
    const setIndex = current.length + 1;
    const id = uuid();

    await dbExecute(
      "INSERT INTO workout_sets (id, exercise_id, set_index, reps, weight_kg, seconds, note) VALUES (?, ?, ?, NULL, NULL, NULL, NULL)",
      [id, exerciseId, setIndex]
    );

    const row: SetRow = {
      id,
      exercise_id: exerciseId,
      set_index: setIndex,
      reps: null,
      weight_kg: null,
      seconds: null,
      note: null,
    };

    setSetsByExercise((prev) => ({
      ...prev,
      [exerciseId]: [...(prev[exerciseId] ?? []), row],
    }));
    setExpanded((p) => ({ ...p, [exerciseId]: true }));
  }

  async function updateSet(setId: string, exerciseId: string, patch: Partial<SetRow>) {
    setSetsByExercise((prev) => ({
      ...prev,
      [exerciseId]: (prev[exerciseId] ?? []).map((s) => (s.id === setId ? { ...s, ...patch } : s)),
    }));

    const merged = (setsByExercise[exerciseId] ?? []).find((s) => s.id === setId);
    const next = { ...merged, ...patch } as SetRow;

    await dbExecute(
      "UPDATE workout_sets SET reps = ?, weight_kg = ?, seconds = ?, note = ? WHERE id = ?",
      [next.reps ?? null, next.weight_kg ?? null, next.seconds ?? null, next.note ?? null, setId]
    );
  }

  async function deleteSet(setId: string, exerciseId: string) {
    await dbExecute("DELETE FROM workout_sets WHERE id = ?", [setId]);

    const remaining = (setsByExercise[exerciseId] ?? []).filter((s) => s.id !== setId);

    for (let i = 0; i < remaining.length; i++) {
      const desired = i + 1;
      if (remaining[i].set_index !== desired) {
        remaining[i] = { ...remaining[i], set_index: desired };
        // eslint-disable-next-line no-await-in-loop
        await dbExecute("UPDATE workout_sets SET set_index = ? WHERE id = ?", [desired, remaining[i].id]);
      }
    }

    setSetsByExercise((prev) => ({ ...prev, [exerciseId]: remaining }));
  }

  return (
    <GlassCard
      title="Workout"
      subtitle="Templates setzen + fügen Übungen hinzu. Sets optional."
      className={className}
      right={
        toast ? (
          <div className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs text-white/80">
            {toast}
          </div>
        ) : session?.session_type ? (
          <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
            {session.session_type}
          </div>
        ) : null
      }
    >
      {!session ? (
        <div className="text-sm text-white/70">Loading…</div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {QUICK_TEMPLATES.map((t) => {
              const active = (session.session_type ?? "") === t;
              return (
                <button
                  key={t}
                  onClick={() => void applyTemplate(t)}
                  className={[
                    "rounded-full px-3 py-1.5 text-xs border",
                    active
                      ? "border-white/20 bg-white/15 text-white"
                      : "border-white/10 bg-white/5 text-white/75 hover:bg-white/10",
                  ].join(" ")}
                >
                  {t}
                </button>
              );
            })}
          </div>

          <div>
            <div className="text-xs text-white/55">Quick exercises</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK_EXERCISES.map((name) => {
                const active = selectedNames.has(name);
                return (
                  <button
                    key={name}
                    onClick={() => (active ? null : void addExercise(name))}
                    className={[
                      "rounded-full px-3 py-1.5 text-xs border",
                      active
                        ? "border-white/20 bg-white/15 text-white"
                        : "border-white/10 bg-white/5 text-white/75 hover:bg-white/10",
                    ].join(" ")}
                    title={active ? "Bereits ausgewählt" : "Hinzufügen"}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex gap-2">
            <input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Eigene Übung (Enter)…"
              className="flex-1 rounded-full border border-white/10 bg-black/10 px-4 py-2 text-sm outline-none placeholder:text-white/30"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  void addExercise(customName);
                  setCustomName("");
                }
              }}
            />
            <button
              onClick={() => {
                void addExercise(customName);
                setCustomName("");
              }}
              className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm hover:bg-white/15"
            >
              Add
            </button>
          </div>

          <div className="space-y-2">
            {exercises.length === 0 ? (
              <div className="text-sm text-white/60">
                Keine Übung ausgewählt. Template klicken oder Chips nutzen.
              </div>
            ) : (
              exercises.map((e) => {
                const isOpen = !!expanded[e.id];
                const sets = setsByExercise[e.id] ?? [];
                return (
                  <div key={e.id} className="rounded-3xl border border-white/10 bg-white/5 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold">{e.name}</div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setExpanded((p) => ({ ...p, [e.id]: !isOpen }))}
                          className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10"
                        >
                          {isOpen ? "Hide sets" : "Show sets"}
                        </button>
                        <button
                          onClick={() => void addSet(e.id)}
                          className="rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs hover:bg-white/15"
                        >
                          + Set
                        </button>
                        <button
                          onClick={() => void removeExercise(e.id)}
                          className="rounded-full border border-white/10 bg-black/10 px-3 py-1.5 text-xs text-white/70 hover:bg-white/10"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    {isOpen ? (
                      <div className="mt-3 space-y-2">
                        {sets.length === 0 ? (
                          <div className="text-xs text-white/55">Keine Sets. Optional „+ Set“.</div>
                        ) : (
                          sets.map((s) => (
                            <div
                              key={s.id}
                              className="grid grid-cols-12 gap-2 items-center rounded-2xl border border-white/10 bg-black/10 px-3 py-2"
                            >
                              <div className="col-span-1 text-xs text-white/55">#{s.set_index}</div>

                              <input
                                className="col-span-3 rounded-full border border-white/10 bg-black/10 px-3 py-1.5 text-xs outline-none placeholder:text-white/30"
                                placeholder="Reps"
                                value={s.reps ?? ""}
                                onChange={(ev) =>
                                  void updateSet(s.id, e.id, {
                                    reps: ev.target.value === "" ? null : Number(ev.target.value),
                                  })
                                }
                              />

                              <input
                                className="col-span-3 rounded-full border border-white/10 bg-black/10 px-3 py-1.5 text-xs outline-none placeholder:text-white/30"
                                placeholder="kg"
                                value={s.weight_kg ?? ""}
                                onChange={(ev) =>
                                  void updateSet(s.id, e.id, {
                                    weight_kg: ev.target.value === "" ? null : Number(ev.target.value),
                                  })
                                }
                              />

                              <input
                                className="col-span-3 rounded-full border border-white/10 bg-black/10 px-3 py-1.5 text-xs outline-none placeholder:text-white/30"
                                placeholder="sec"
                                value={s.seconds ?? ""}
                                onChange={(ev) =>
                                  void updateSet(s.id, e.id, {
                                    seconds: ev.target.value === "" ? null : Number(ev.target.value),
                                  })
                                }
                              />

                              <button
                                className="col-span-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10"
                                onClick={() => void deleteSet(s.id, e.id)}
                              >
                                Delete
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </GlassCard>
  );
}


